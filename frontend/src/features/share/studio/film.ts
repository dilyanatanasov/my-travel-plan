import { bestView } from '../../../components/TravelMap/globeUtils';
import { travelEase } from '../../../components/FlightMap/flightMotion';
import { geoDistance } from 'd3-geo';
import { tripDestination } from './buildStory';
import { CARD, cityOf, printCard, sceneOf, type StoryPlaceScene } from './places';
import {
  body,
  clamp,
  CREAM,
  display,
  drawDot,
  drawGlobe,
  drawRoute,
  drawText,
  drawTraveller,
  ease,
  formatKm,
  INK_TEAL,
  lift,
  loadStudioFonts,
  loadStudioWorld,
  lonLat,
  MIST,
  mix,
  prepareRoutes,
  routeOf,
  skyGradient,
  TEAL_GLOBE,
  TEAL_SKY,
  uniquePlaces,
  uniqueRoutes,
  type Camera,
  type Route,
} from './painter';
import { ShareStudioError, type Film, type ShareStory, type StoryLeg, type StoryTrip } from './types';

const WIDTH = 1080;
const HEIGHT = 1920;
const OPENING = 1.6;
const PAUSE = 0.22;
const PULL_BACK = 1.8;
const ENDING = 2.2;
const PHOTO_HOLD = 1.4;
const POSTER_HOLD = 1.15;
/** Long enough to tell a year, short enough to be watched to the end. */
export const MAX_FILM_SECONDS = 45;
/** A year or a trip is told in full; a lifetime is a selection of trips. */
export const MAX_FILM_LEGS: Record<ShareStory['kind'], number> = { year: 40, trip: 40, all: 20 };

export interface FilmLeg {
  leg: StoryLeg;
  /** When the film turns to it; later than that it takes off. */
  begin: number;
  /** Take-off and landing, in seconds. */
  start: number;
  land: number;
  /** When the next leg may begin. */
  leave: number;
  /** The counter when it takes off and when it lands. */
  kmBefore: number;
  kmAfter: number;
  hasPhoto: boolean;
  /** The poster of the place, and when it is held up. */
  poster: { place: StoryPlaceScene; from: number; to: number } | null;
  caption: { title: string; detail: string };
}

export interface FilmPlan {
  legs: FilmLeg[];
  /** The camera starts pulling back to show everything. */
  back: number;
  duration: number;
  totalKm: number;
}

/** A film's planes swoop harder than the map's; the rest move as they do there. */
const paced = (mode: StoryLeg['mode'], t: number) =>
  mode === 'flight' ? ease(t) : travelEase(mode, t);

/**
 * Trips are kept or left out whole, so nobody is left stranded halfway home.
 * Those with the most countries not seen before come first, then the longest;
 * the ones kept stay in order.
 */
export function featuredLegs(story: ShareStory, max = MAX_FILM_LEGS[story.kind]): StoryLeg[] {
  const everything = story.trips.flatMap((trip) => trip.legs);
  if (everything.length <= max) return everything;
  const unseen = new Set<string>(story.countries.map((c) => c.iso3));
  const ranked = story.trips
    .map((trip) => {
      const fresh = new Set(
        trip.legs.flatMap((l) => [l.from.iso3, l.to.iso3]).filter((iso) => iso && unseen.has(iso)),
      );
      fresh.forEach((iso) => iso && unseen.delete(iso));
      return { trip, fresh: fresh.size, km: trip.legs.reduce((sum, l) => sum + l.km, 0) };
    })
    .sort((a, b) => b.fresh - a.fresh || b.km - a.km);
  const kept = new Set<StoryTrip>();
  let room = max;
  for (const { trip } of ranked) {
    if (trip.legs.length > room) continue;
    kept.add(trip);
    room -= trip.legs.length;
  }
  // Only when every single trip is longer than a film can be.
  if (kept.size === 0) return ranked[0].trip.legs.slice(0, max);
  return story.trips.filter((trip) => kept.has(trip)).flatMap((trip) => trip.legs);
}

/**
 * A leg is about where it lands, unless only the way home was logged: then
 * the place it leaves is the one that was visited.
 */
function isWayHomeOnly(leg: StoryLeg, story: ShareStory, landedBefore: boolean): boolean {
  const counted = (iso: string | null) => story.countries.some((c) => c.iso3 === iso);
  const goesHome =
    leg.to.iso3 !== null && story.lit.includes(leg.to.iso3) && !counted(leg.to.iso3);
  return goesHome && counted(leg.from.iso3) && !landedBefore;
}

/** "Istanbul", not the suburb its airport stands in. */
const nameOf = (stop: StoryLeg['to']) => cityOf(stop)?.name ?? stop.name;

/** Pure timing, so the length and the counter can be checked without a canvas. */
export function planFilm(story: ShareStory, photoLegIds: ReadonlySet<number> = new Set()): FilmPlan {
  const all = story.trips.flatMap((trip) => trip.legs);
  const featured = featuredLegs(story);
  // Flown and overland are never added up, except inside a single trip.
  const counts = (leg: StoryLeg) =>
    story.kind === 'trip' || story.km === 0 || leg.mode === 'flight' ? leg.km : 0;
  const totalKm = Math.round(all.reduce((sum, leg) => sum + counts(leg), 0));

  const natural = featured.map((leg) => 0.85 + routeOf(leg).span * 0.45);
  const flying = natural.reduce((a, b) => a + b, 0);
  const budget = MAX_FILM_SECONDS - OPENING - PULL_BACK - ENDING - featured.length * PAUSE;
  const homeward = featured.map((leg, i) =>
    isWayHomeOnly(leg, story, featured.slice(0, i).some((l) => l.to.name === leg.from.name)),
  );
  // Pictures get their time from the flights, but only up to a point.
  const allowance = Math.max(0, budget - flying * 0.5);
  let holding = 0;
  const hold = (seconds: number) => {
    if (holding + seconds > allowance) return false;
    holding += seconds;
    return true;
  };
  // The owner's own photos first, then a poster the first time each place comes up.
  const held = new Set(featured.filter((leg) => photoLegIds.has(leg.id) && hold(PHOTO_HOLD)));
  const posters = new Map<StoryLeg, StoryPlaceScene>();
  const shown = new Set<string>();
  featured.forEach((leg, i) => {
    const place = sceneOf(homeward[i] ? leg.from : leg.to, story);
    if (!place || shown.has(place.id) || held.has(leg) || !hold(POSTER_HOLD)) return;
    shown.add(place.id);
    posters.set(leg, place);
  });
  const pace = Math.min(1, (budget - holding) / Math.max(flying, 0.01));

  let clock = OPENING;
  let km = 0;
  let next = 0;
  const legs = featured.map((leg, i): FilmLeg => {
    const kmBefore = km;
    // Legs that were skipped still count: their distance rides along.
    while (next < all.length) {
      const counting = all[next++];
      km += counts(counting);
      if (counting === leg) break;
    }
    const begin = clock;
    const place = posters.get(leg);
    // A place we only ever leave is shown before leaving it.
    const start = begin + (place && homeward[i] ? POSTER_HOLD : 0);
    const land = start + natural[i] * pace;
    const hasPhoto = held.has(leg);
    clock = land + PAUSE + (hasPhoto ? PHOTO_HOLD : place && !homeward[i] ? POSTER_HOLD : 0);
    const [from, to] = homeward[i] ? [begin + 0.1, start + 0.1] : [land + 0.1, clock - 0.05];
    return {
      leg,
      begin,
      start,
      land,
      leave: clock,
      kmBefore,
      kmAfter: i === featured.length - 1 ? totalKm : km,
      hasPhoto,
      poster: place ? { place, from, to } : null,
      caption: homeward[i]
        ? { title: nameOf(leg.from), detail: `back to ${nameOf(leg.to)}` }
        : { title: nameOf(leg.to), detail: `from ${nameOf(leg.from)}` },
    };
  });
  return { legs, back: clock, duration: clock + PULL_BACK + ENDING, totalKm };
}

interface Key {
  at: number;
  lon: number;
  lat: number;
  R: number;
}

/** Camera keys in time order, longitudes unrolled so it never spins the long way. */
function cameraPath(plan: FilmPlan, routes: Route[], story: ShareStory): Key[] {
  // Close enough to follow a short hop, never so close that it stops being a globe.
  // A single trip may be a drive, so there the camera goes much closer.
  const isTrip = story.kind === 'trip';
  const closeness = (span: number) =>
    isTrip ? clamp(540 / (span + 0.1), 470, 3000) : clamp(540 / (span + 0.25), 470, 1700);
  const first = plan.legs[0].leg.from;
  const keys: Key[] = [
    { at: 0, lon: first.lon - 18, lat: first.lat * 0.55, R: 410 },
    { at: OPENING, lon: first.lon, lat: first.lat * 0.92, R: Math.min(closeness(routes[0].span), 760) },
  ];
  plan.legs.forEach(({ leg, begin, start, land, leave }, i) => {
    const R = closeness(routes[i].span);
    const before = plan.legs[i - 1]?.leg.to;
    if (before && (before.lon !== leg.from.lon || before.lat !== leg.from.lat)) {
      keys.push({ at: begin + 0.05, lon: leg.from.lon, lat: leg.from.lat * 0.92, R: Math.min(R, 700) });
    }
    if (start - begin > 1) keys.push({ at: start, lon: leg.from.lon, lat: leg.from.lat * 0.92, R: Math.min(R, 700) * 1.04 });
    const middle = routes[i].at(0.5);
    keys.push({ at: mix(start, land, 0.5), lon: middle.lon, lat: middle.lat * 0.92, R });
    keys.push({ at: land + 0.1, lon: leg.to.lon, lat: leg.to.lat * 0.92, R: R * 1.04 });
    if (leave - land > 1) keys.push({ at: leave, lon: leg.to.lon, lat: leg.to.lat * 0.92, R: R * 1.08 });
  });
  const every = story.trips.flatMap((t) => t.legs).flatMap((l) => [lonLat(l.from), lonLat(l.to)]);
  const view = bestView(every);
  const lat = clamp(view.lat - 6, -45, 45);
  // A year spent in one corner of the world ends closer to that corner.
  const reach = Math.max(...every.map((p) => geoDistance(p, [view.lon, view.lat])), 0.05);
  const R = clamp(420 / Math.sin(Math.min(reach, Math.PI / 2)), 500, isTrip ? 2200 : 640);
  keys.push({ at: plan.back + PULL_BACK - 0.1, lon: view.lon - 6, lat, R });
  keys.push({ at: plan.duration, lon: view.lon + 8, lat, R });
  for (let i = 1; i < keys.length; i++) {
    const step = ((((keys[i].lon - keys[i - 1].lon + 180) % 360) + 360) % 360) - 180;
    keys[i].lon = keys[i - 1].lon + step;
  }
  return keys;
}

function lookAt(keys: Key[], s: number): Camera {
  let i = 0;
  while (i < keys.length - 2 && s > keys[i + 1].at) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const u = clamp((s - a.at) / Math.max(0.01, b.at - a.at));
  const t = u * u * (3 - 2 * u);
  return {
    x: WIDTH / 2,
    y: HEIGHT * 0.54,
    lon: mix(a.lon, b.lon, t),
    lat: mix(a.lat, b.lat, t),
    R: mix(a.R, b.R, t),
  };
}

function drawPostcard(
  g: CanvasRenderingContext2D,
  photo: HTMLImageElement,
  shown: number,
  tilt: number,
) {
  if (shown <= 0) return;
  const size = 520;
  const edge = 26;
  g.save();
  g.globalAlpha = shown;
  g.translate(WIDTH / 2, HEIGHT * 0.54 - 90 + 60 * (1 - shown));
  g.rotate(tilt);
  g.scale(mix(0.9, 1, shown), mix(0.9, 1, shown));
  g.fillStyle = 'rgba(4,20,22,.3)';
  g.fillRect(-size / 2 - edge + 10, -size / 2 - edge + 16, size + edge * 2, size + edge * 2 + 56);
  g.fillStyle = '#fffdf9';
  g.fillRect(-size / 2 - edge, -size / 2 - edge, size + edge * 2, size + edge * 2 + 56);
  const w = photo.naturalWidth || photo.width;
  const h = photo.naturalHeight || photo.height;
  const side = Math.min(w, h);
  g.drawImage(photo, (w - side) / 2, (h - side) / 2, side, side, -size / 2, -size / 2, size, size);
  g.restore();
}

/** The poster springs up from the place, and settles a little askew. */
function drawPrint(g: CanvasRenderingContext2D, card: HTMLCanvasElement, shown: number, tilt: number) {
  if (shown <= 0) return;
  g.save();
  g.globalAlpha = clamp(shown * 1.6);
  g.translate(WIDTH / 2, HEIGHT * 0.54 - 10 + 150 * (1 - shown));
  g.rotate(tilt * shown);
  g.scale(mix(0.45, 1, shown), mix(0.45, 1, shown));
  const [x, y] = [-CARD.width / 2, -CARD.height / 2];
  g.fillStyle = 'rgba(4,20,22,.32)';
  g.fillRect(x + 12, y + 18, CARD.width, CARD.height);
  g.drawImage(card, x, y);
  g.restore();
}

/**
 * The film: the whole planet, one flight at a time, then every route with
 * the totals. Nothing is remembered between frames, so an exporter can ask
 * for any second and a preview can start anywhere.
 */
export async function createFilm(
  story: ShareStory,
  opts: { photos?: Map<number, HTMLImageElement> } = {},
): Promise<Film> {
  const all = story.trips.flatMap((trip) => trip.legs);
  if (all.length === 0) throw new ShareStudioError('Add a journey to make a film');
  const photos = opts.photos ?? new Map<number, HTMLImageElement>();
  const names = [
    story.title,
    story.period,
    'back to from',
    ...story.countries.map((c) => c.name),
    ...all.flatMap((l) => [l.from, l.to]).flatMap((p) => [p.name, nameOf(p)]),
  ].join('');
  const [world] = await Promise.all([
    loadStudioWorld(),
    loadStudioFonts([...new Set(names + 'Aa0,')].join('')),
    prepareRoutes(featuredLegs(story)),
  ]);

  const usable = [...photos].filter(([, image]) => image.width > 0 && image.height > 0);
  const plan = planFilm(story, new Set(usable.map(([id]) => id)));
  const cards = new Map(
    plan.legs.flatMap(({ leg, poster }) => (poster ? [[leg, printCard(poster.place)] as const] : [])),
  );
  const routes = plan.legs.map(({ leg }) => routeOf(leg));
  const keys = cameraPath(plan, routes, story);
  const everyRoute = uniqueRoutes(all);
  const everyPlace = uniquePlaces(all);
  const crowd = clamp((everyRoute.length - 12) / 60);

  // When each country lights up; whatever is never landed in joins at the end.
  const born = new Map<string, number>();
  const canLight = new Set<string>(story.lit);
  const light = (iso: string | null, at: number) => {
    if (iso && canLight.has(iso) && !born.has(iso)) born.set(iso, at);
  };
  light(plan.legs[0].leg.from.iso3, -1);
  plan.legs.forEach(({ leg, begin, land }) => {
    light(leg.from.iso3, begin);
    light(leg.to.iso3, land - 0.12);
  });
  story.lit.forEach((iso) => light(iso, plan.back + 0.5));

  const isTrip = story.kind === 'trip';
  const start = all[0].from;
  const end = tripDestination(all) ?? all[0].to;
  const onlyFlights = story.flights === all.length;
  const facts: [string, string][] = [
    [String(story.countries.length), story.countries.length === 1 ? 'country' : 'countries'],
    onlyFlights || !isTrip
      ? [String(story.flights), story.flights === 1 ? 'flight' : 'flights']
      : [String(all.length), all.length === 1 ? 'leg' : 'legs'],
    [formatKm(plan.totalKm), 'km'],
  ].filter(([n]) => n !== '0') as [string, string][];

  const draw = (g: CanvasRenderingContext2D, seconds: number) => {
    const s = clamp(seconds, 0, plan.duration);
    const cam = lookAt(keys, s);
    g.save();
    skyGradient(g, WIDTH, HEIGHT, TEAL_SKY);
    const lit = new Map<string, number>();
    born.forEach((at, iso) => lit.set(iso, clamp((s - at) / 0.5)));
    drawGlobe(g, cam, TEAL_GLOBE, world.coarse, lit, world.centreOf);

    const finale = clamp((s - plan.back - 0.3) / 0.9);
    if (finale > 0) {
      everyRoute.forEach((route) =>
        drawRoute(g, cam, route, {
          color: CREAM,
          width: 4.8 - 2.2 * crowd,
          shadow: '#1a0f05',
          alpha: finale * (1 - 0.3 * crowd),
        }),
      );
    }
    plan.legs.forEach(({ start: from, land }, i) => {
      if (s < from || finale >= 1) return;
      const landed = s > land;
      drawRoute(g, cam, routes[i], {
        color: CREAM,
        width: landed ? 4.8 : 8,
        shadow: '#1a0f05',
        upTo: paced(plan.legs[i].leg.mode, clamp((s - from) / (land - from))),
        fade: !landed,
        alpha: 1 - finale,
      });
    });
    const reached = new Set(
      plan.legs.flatMap(({ leg, begin: from, land }) => [
        ...(s >= from ? [`${leg.from.lon},${leg.from.lat}`] : []),
        ...(s >= land ? [`${leg.to.lon},${leg.to.lat}`] : []),
      ]),
    );
    for (const place of everyPlace) {
      const alpha = reached.has(`${place.lon},${place.lat}`) ? 1 : finale;
      const at = alpha > 0 && lift(cam, place.lon, place.lat);
      if (!at || !at.seen) continue;
      g.globalAlpha = alpha;
      drawDot(g, at.x, at.y, 9 - 4 * crowd * finale, INK_TEAL, CREAM);
      g.globalAlpha = 1;
    }

    const index = plan.legs.findIndex(({ begin: from, leave }) => s >= from - 0.1 && s < leave - 0.1);
    const current = index >= 0 ? plan.legs[index] : null;
    if (current) {
      const { leg, start: from, land } = current;
      const done = clamp((s - from) / (land - from));
      const size = clamp(routes[index].span * cam.R * 0.5, 56, 92);
      drawTraveller(g, cam, routes[index], paced(leg.mode, done), size, INK_TEAL, s * 1000);
      const ripple = clamp((s - land + 0.1) / 0.4);
      const at = lift(cam, leg.to.lon, leg.to.lat);
      if (ripple > 0 && ripple < 1 && at.seen) {
        g.globalAlpha = 1 - ripple;
        g.beginPath();
        g.arc(at.x, at.y, 12 + 80 * ripple, 0, Math.PI * 2);
        g.strokeStyle = '#ffd23f';
        g.lineWidth = 6;
        g.stroke();
        g.globalAlpha = 1;
      }
      const photo = current.hasPhoto ? photos.get(leg.id) : undefined;
      if (photo) {
        const shown = Math.min(clamp((s - land - 0.12) / 0.25), clamp((current.leave - 0.1 - s) / 0.25));
        drawPostcard(g, photo, ease(shown), index % 2 ? 0.05 : -0.05);
      }
      const card = cards.get(leg);
      if (card && current.poster) {
        const { from: up, to: down } = current.poster;
        const shown = Math.min(clamp((s - up) / 0.24), clamp((down - s) / 0.18));
        drawPrint(g, card, ease(shown), index % 2 ? 0.035 : -0.035);
      }
    }

    for (const [y0, y1] of [[580, 0], [HEIGHT - 520, HEIGHT]]) {
      const band = g.createLinearGradient(0, y0, 0, y1);
      band.addColorStop(0, 'rgba(8,38,40,0)');
      band.addColorStop(0.55, 'rgba(8,38,40,.76)');
      band.addColorStop(1, 'rgba(8,38,40,.96)');
      g.fillStyle = band;
      g.fillRect(0, Math.min(y0, y1), WIDTH, Math.abs(y1 - y0));
    }

    const centre = { align: 'center' as const, max: WIDTH - 140 };
    const big = { ...centre, face: display };
    if (s < OPENING) {
      g.globalAlpha = 1 - clamp((s - OPENING + 0.35) / 0.3);
      drawText(g, isTrip ? story.title : 'Where I went', WIDTH / 2, 264, 124, CREAM, big);
      drawText(g, story.period, WIDTH / 2, 356, 56, MIST, centre);
    } else if (s < plan.back + 0.35) {
      // The caption changes hands while the plane is on the ground.
      const caption = [...plan.legs].reverse().find(({ begin: from }) => s >= from - 0.1) ?? plan.legs[0];
      const shown = Math.min(clamp((s - caption.begin + 0.1) / 0.25), 1 - clamp((s - plan.back) / 0.35));
      g.globalAlpha = shown;
      drawText(g, caption.caption.title, WIDTH / 2, 256 + 24 * (1 - shown), 132, CREAM, big);
      drawText(g, caption.caption.detail, WIDTH / 2, 340, 48, MIST, centre);
      if (s < plan.back) g.globalAlpha = 1;
      const flown = paced(caption.leg.mode, clamp((s - caption.start) / (caption.land - caption.start)));
      drawText(g, `${formatKm(mix(caption.kmBefore, caption.kmAfter, flown))} km`, WIDTH / 2, HEIGHT - 210, 92, CREAM, big);
      drawText(g, 'mycontrail.com', WIDTH / 2, HEIGHT - 130, 38, MIST, centre);
    } else {
      const shown = clamp((s - plan.back - 0.5) / 0.7);
      g.globalAlpha = shown;
      drawText(g, isTrip && start.name !== end.name ? `${start.name} to ${end.name}` : story.title, WIDTH / 2, 284, isTrip ? 124 : 168, CREAM, big);
      if (story.kind !== 'year' && story.period) {
        drawText(g, story.period, WIDTH / 2, 364, 48, MIST, centre);
      }
      const slot = (WIDTH - 140) / facts.length;
      facts.forEach(([value, label], i) => {
        const x = 70 + slot * (i + 0.5);
        drawText(g, value, x, HEIGHT - 290, 100, CREAM, { ...big, max: slot - 24 });
        drawText(g, label, x, HEIGHT - 226, 42, MIST, { ...centre, max: slot - 24 });
      });
      drawText(g, 'mycontrail.com', WIDTH / 2, HEIGHT - 120, 44, '#ffd23f', { ...centre, face: (n) => body(n, 700) });
    }
    g.globalAlpha = 1;
    g.restore();
  };

  return { width: WIDTH, height: HEIGHT, duration: plan.duration, draw };
}
