import {
  geoArea,
  geoAzimuthalEqualArea,
  geoCentroid,
  geoDistance,
  geoPath,
} from 'd3-geo';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { tripDestination } from './buildStory';
import {
  bestView,
  body,
  clamp,
  CREAM,
  display,
  drawDot,
  drawGlobe,
  drawPlane,
  drawRoute,
  drawText,
  drawTraveller,
  formatKm,
  INK_TEAL,
  lift,
  loadStudioFonts,
  loadStudioWorld,
  lonLat,
  MIST,
  placeKey,
  prepareRoutes,
  routeOf,
  skyGradient,
  TEAL_GLOBE,
  TEAL_SKY,
  uniquePlaces,
  uniqueRoutes,
  type Camera,
  type GlobePalette,
  type StudioWorld,
} from './painter';
import {
  FORMAT_SIZE,
  ShareStudioError,
  type PosterFormat,
  type PosterId,
  type ShareStory,
  type StoryLeg,
} from './types';

type Ctx = CanvasRenderingContext2D;

/** What every design is handed: the frame, and where its text may start. */
interface Sheet {
  g: Ctx;
  W: number;
  H: number;
  /** Added above the title; story apps cover the top of a 9:16 picture. */
  top: number;
  /** Baseline of the address. */
  foot: number;
  world: StudioWorld;
}

const SITE = 'mycontrail.com';
const MARGIN = 70;
const legsOf = (story: ShareStory) => story.trips.flatMap((trip) => trip.legs);
const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

/** "9 countries, 8 flights, 26,096 km", without the parts that are zero. */
function summary(story: ShareStory): string {
  const legs = legsOf(story).length;
  return [
    story.countries.length > 0 && count(story.countries.length, 'country', 'countries'),
    story.flights > 0 && count(story.flights, 'flight'),
    story.flights === 0 && legs > 0 && count(legs, 'journey'),
    story.km > 0 && `${formatKm(story.km)} km`,
    story.km === 0 && story.overlandKm > 0 && `${formatKm(story.overlandKm)} km over land`,
  ]
    .filter(Boolean)
    .join(', ');
}

const address = ({ g, W, foot }: Sheet, color: string) =>
  drawText(g, SITE, W - MARGIN, foot, 32, color, { align: 'right' });

/* ---------- Orbit: every route at once, rising off the planet ---------- */

function orbit(sheet: Sheet, story: ShareStory) {
  const { g, W, H, top, world } = sheet;
  skyGradient(g, W, H, TEAL_SKY);
  const legs = legsOf(story);
  const points = legs.length
    ? legs.flatMap((leg) => [lonLat(leg.from), lonLat(leg.to)])
    : story.lit.map(world.centreOf).filter((at) => at !== null);
  const view = bestView(points);
  const R = 610 + top * 0.4;
  // Looking from a little south lifts the routes into the open part of the frame.
  const cam: Camera = { x: W / 2, y: H * 0.71, R, lon: view.lon, lat: clamp(view.lat - 16, -50, 40) };
  drawGlobe(g, cam, TEAL_GLOBE, world.coarse, new Map(story.lit.map((iso) => [iso, 1])), world.centreOf);

  const routes = uniqueRoutes(legs);
  const busy = clamp((routes.length - 12) / 60);
  const width = 6 - 3.4 * busy;
  routes.forEach((route) =>
    drawRoute(g, cam, route, { color: CREAM, width, shadow: '#231407', alpha: 1 - 0.3 * busy }),
  );
  for (const place of uniquePlaces(legs)) {
    const at = lift(cam, place.lon, place.lat);
    if (at.seen) drawDot(g, at.x, at.y, 10 - 5 * busy, INK_TEAL, CREAM);
  }

  // A few travellers, the farthest first, never on top of each other.
  const parked: { x: number; y: number }[] = [];
  for (const route of [...routes].sort((a, b) => b.span - a.span)) {
    if (parked.length >= 3) break;
    const q = route.at(0.46);
    const at = lift(cam, q.lon, q.lat, q.alt);
    const inFrame = at.seen && at.x > 60 && at.x < W - 60 && at.y < sheet.foot - 120;
    if (!inFrame || parked.some((p) => Math.hypot(p.x - at.x, p.y - at.y) < 170)) continue;
    parked.push(at);
    drawTraveller(g, cam, route, 0.46, 74, INK_TEAL);
  }

  drawText(g, story.title, MARGIN, 170 + top, 132, CREAM, { face: display, max: W - MARGIN * 2 });
  drawText(g, summary(story), MARGIN + 4, 232 + top, 38, MIST, { max: W - MARGIN * 2 });
  const fade = g.createLinearGradient(0, H - 260, 0, H);
  fade.addColorStop(0, 'rgba(6,32,34,0)');
  fade.addColorStop(1, 'rgba(6,32,34,.92)');
  g.fillStyle = fade;
  g.fillRect(0, H - 260, W, 260);
  address(sheet, CREAM);
}

/* ---------- Contrails: no map, just the trails left in the sky ---------- */

function contrails(sheet: Sheet, story: ShareStory) {
  const { g, W, H, top, foot } = sheet;
  skyGradient(g, W, H, ['#2f7fb8', '#5fa5cb', '#8cc4dd', '#f8d9b4']);
  const flights = legsOf(story).filter((leg) => leg.mode === 'flight');
  const pairs = new Map<string, StoryLeg>();
  for (const leg of flights) {
    const key = [placeKey(leg.from), placeKey(leg.to)].sort().join('|');
    if (!pairs.has(key)) pairs.set(key, leg);
  }
  const all = [...pairs.values()];
  const cap = H > 1500 ? 11 : 8;
  // The longest flights, still in the order they were flown.
  const kept = new Set([...all].sort((a, b) => b.km - a.km).slice(0, cap));
  const rows = all.filter((leg) => kept.has(leg));
  const longest = Math.max(...rows.map((leg) => leg.km), 1);

  const from = 262 + top;
  const room = foot - 56 - from;
  const pitch = Math.min(room / rows.length, 230);
  const start = from + (room - pitch * rows.length) * 0.35;
  const size = clamp(pitch / 118, 0.9, 1.7);
  rows.forEach((leg, i) => {
    const length = 210 + (leg.km / Math.max(longest, 4000)) * 600;
    const bend = Math.min(18 + length * 0.055, pitch * 0.42);
    const x = MARGIN + ((i * 187) % Math.max(40, 890 - length));
    const y = start + pitch * i + pitch * 0.5;
    const mid = (t: number) => [x + length * t, y - bend * Math.sin(Math.PI * t * 0.8)];
    const upper: number[][] = [];
    const lower: number[][] = [];
    for (let k = 0; k <= 60; k++) {
      const [px, py] = mid(k / 60);
      const r = (1.5 + 8 * (1 - k / 60)) * size;
      upper.push([px, py - r]);
      lower.unshift([px, py + r]);
    }
    const trail = g.createLinearGradient(x, 0, x + length, 0);
    trail.addColorStop(0, 'rgba(255,255,255,.14)');
    trail.addColorStop(1, '#fff');
    g.fillStyle = trail;
    g.beginPath();
    [...upper, ...lower].forEach(([px, py]) => g.lineTo(px, py));
    g.fill();
    const [ex, ey] = mid(1);
    const [bx, by] = mid(0.97);
    drawPlane(g, ex + 16 * size, ey + 2, Math.atan2(ey - by, ex - bx), 54 * size, '#fff');
    drawText(g, `${leg.from.name} to ${leg.to.name}`, x, y + 40 * size, 30 * Math.min(size, 1.3), '#0d3550', {
      max: W - MARGIN - x,
    });
  });

  drawText(g, `${formatKm(story.km)} km`, MARGIN, 172 + top, 128, '#fff', { face: display, max: W - MARGIN * 2 });
  drawText(g, `of sky ${story.period}`.trim(), MARGIN + 4, 244 + top, 38, '#fff');
  const hidden = all.length - rows.length;
  if (hidden > 0) drawText(g, `and ${count(hidden, 'more route')}`, MARGIN, foot, 32, '#0d3550');
  address(sheet, '#0d3550');
}

/* ---------- Collection: countries as shapes ---------- */

/**
 * The part of a country people would recognise. Without this, one far
 * island (the Canaries, French Guiana) shrinks the mainland to a speck.
 */
function mainland(shape: Feature): Polygon | MultiPolygon {
  const geometry = shape.geometry as Polygon | MultiPolygon;
  if (geometry.type !== 'MultiPolygon') return geometry;
  const parts = geometry.coordinates
    .map((coordinates): Polygon => ({ type: 'Polygon', coordinates }))
    .map((part) => ({ part, area: geoArea(part) }))
    .sort((a, b) => b.area - a.area);
  const heart = geoCentroid(parts[0].part);
  const reach = 0.14 + Math.sqrt(parts[0].area) * 0.3;
  return {
    type: 'MultiPolygon',
    coordinates: parts
      .filter(({ part }) => geoDistance(geoCentroid(part), heart) < reach)
      .map(({ part }) => part.coordinates),
  };
}

function collection(sheet: Sheet, story: ShareStory) {
  const { g, W, H, top, foot, world } = sheet;
  g.fillStyle = '#e8552d';
  g.fillRect(0, 0, W, H);
  const list = story.countries;
  const from = 280 + top;
  const area = { w: W - MARGIN * 2, h: foot - 60 - from };

  // The column count that gives each country the most room.
  let cols = 1;
  let best = 0;
  for (let c = 1; c <= 14; c++) {
    const side = Math.min(area.w / c, area.h / Math.ceil(list.length / c));
    if (side > best * 1.001) {
      best = side;
      cols = c;
    }
  }
  const rows = Math.ceil(list.length / cols);
  const cw = area.w / cols;
  const rh = Math.min(area.h / rows, cw * 1.15);
  const y0 = from + (area.h - rh * rows) * 0.4;
  const named = cw >= 150;
  const label = named ? clamp(cw * 0.105, 20, 44) : 0;
  const gap = cw * 0.09;
  const inks = ['#fff1dc', '#ffc857', '#1b2f4b'];

  list.forEach(({ iso3, name }, i) => {
    const row = Math.floor(i / cols);
    // A short last row sits in the middle rather than trailing off.
    const inRow = row === rows - 1 ? list.length - row * cols : cols;
    const x = MARGIN + ((cols - inRow) * cw) / 2 + (i % cols) * cw;
    const y = y0 + row * rh;
    const boxBottom = y + rh - (named ? label * 2.1 : gap);
    g.fillStyle = inks[(i + row) % 3];
    const found = world.fine.find((c) => c.iso3 === iso3);
    if (found) {
      const shape = mainland(found.feature);
      const [lon, lat] = geoCentroid(shape);
      // Malta drawn as big as France is only its map's straight edges.
      const inset = geoArea(shape) < 3e-5 ? cw * 0.22 : 0;
      const projection = geoAzimuthalEqualArea()
        .rotate([-lon, -lat])
        .fitExtent(
          [
            [x + gap + inset, y + gap * 0.4 + inset],
            [x + cw - gap - inset, boxBottom - inset],
          ],
          shape,
        );
      g.beginPath();
      geoPath(projection, g)(shape);
      g.fill();
    } else {
      drawDot(g, x + cw / 2, (y + boxBottom) / 2, cw * 0.12, inks[(i + row) % 3]);
    }
    if (named) {
      drawText(g, name, x + cw / 2, y + rh - label * 0.7, label, '#fff', {
        face: (s) => body(s, 700),
        align: 'center',
        max: cw - 12,
      });
    }
  });

  drawText(g, count(list.length, 'country', 'countries'), MARGIN, 165 + top, 118, '#fff', {
    face: display,
    max: W - MARGIN * 2,
  });
  drawText(g, `collected ${story.period}`.trim(), MARGIN + 4, 222 + top, 38, '#ffe9d6');
  address(sheet, '#fff');
}

/* ---------- Departures: the year as an airport board ---------- */

function departures(sheet: Sheet, story: ShareStory) {
  const { g, W, H, top, foot } = sheet;
  const ink = '#17191c';
  const yellow = '#ffd23f';
  const grey = '#a9b0b8';
  g.fillStyle = ink;
  g.fillRect(0, 0, W, H);
  g.fillStyle = yellow;
  g.fillRect(0, 0, W, 236 + top);
  drawPlane(g, 122, 122 + top, -0.5, 104, ink);
  const heading = story.kind === 'year' ? `Departures ${story.title.replace(/\D/g, '')}` : 'Departures';
  drawText(g, heading, 206, 150 + top, 84, ink, { face: display, max: W - 206 - MARGIN });

  let rows = story.trips.flatMap((trip) =>
    trip.legs
      .filter((leg) => leg.mode === 'flight')
      .map((leg) => ({
        date: trip.dateLabel,
        to: leg.to,
        back: placeKey(leg.to) === placeKey(trip.legs[0].from),
      })),
  );
  const total = rows.length;
  const from = 276 + top;
  const until = foot - 176;
  const cap = Math.floor((until - from) / 100);
  // When the board is full, flights home go first, then the oldest.
  if (rows.length > cap) rows = rows.filter((row) => !row.back);
  if (rows.length > cap) rows = rows.slice(-cap);
  const rh = Math.min((until - from) / Math.max(rows.length, 6), 132);
  const dated = rows.some((row) => row.date);
  const cityX = !dated ? 76 : story.kind === 'all' ? 286 : 262;
  rows.forEach((row, i) => {
    const y = from + i * rh;
    const h = rh - 10;
    const base = y + h / 2 + 17;
    g.fillStyle = '#22252a';
    g.fillRect(50, y, W - 100, h);
    g.fillStyle = ink;
    g.fillRect(50, y + h / 2 - 1, W - 100, 2);
    // One date per trip: its next flights sit under it.
    if (row.date && row.date !== rows[i - 1]?.date) {
      drawText(g, row.date, 76, base - 3, 38, grey, { max: cityX - 90 });
    }
    drawText(g, row.to.name, cityX, base, 50, '#fff', { face: (s) => body(s, 700), max: 850 - cityX });
    drawText(g, row.to.code ?? '', W - 78, base, 50, yellow, { face: (s) => body(s, 700), align: 'right' });
  });

  drawText(g, `${formatKm(story.km)} km flown`, 60, foot - 64, 70, '#fff', { face: display, max: W - 120 });
  const hidden = total - rows.length;
  const line = [
    story.countries.length > 0 && count(story.countries.length, 'country', 'countries'),
    count(story.flights, 'flight'),
    hidden > 0 && `${hidden.toLocaleString('en-GB')} more not shown`,
  ].filter(Boolean);
  drawText(g, line.join(', '), 62, foot, 34, grey, { max: 640 });
  drawText(g, SITE, W - 60, foot, 32, yellow, { align: 'right' });
}

/* ---------- One trip ---------- */

const PLUM_GLOBE: GlobePalette = {
  sea: '#7a2f4f',
  land: '#a8486a',
  line: '#8f3a5b',
  visited: '#ffd9a0',
  shade: 'rgba(50,8,34,.45)',
  lineWidth: 1.4,
};

function oneTrip(sheet: Sheet, story: ShareStory) {
  const { g, W, H, top, world } = sheet;
  const plum = PLUM_GLOBE.sea;
  g.fillStyle = '#f7c9b0';
  g.fillRect(0, 0, W, H);
  const legs = legsOf(story);
  const start = legs[0].from;
  const end = tripDestination(legs) ?? legs[0].to;

  const places = uniquePlaces(legs);
  const stops = places.map(lonLat);
  // Halfway along the trip's widest reach, so both ends fit.
  const far = geoDistance(lonLat(start), lonLat(end));
  const middle = far > 0.0001 ? routeOf({ ...legs[0], mode: 'flight', from: start, to: end }).at(0.5) : start;
  const reach = Math.max(...stops.map((p) => geoDistance(p, [middle.lon, middle.lat])), 0.02);
  // Close enough to fill the frame, far enough to keep the horizon in it.
  const focus = H * 0.61;
  const horizon = 450 + top;
  const R =
    reach > 0.8
      ? clamp(390 / Math.sin(Math.min(reach, Math.PI / 2)), 430, 600)
      : clamp(400 / Math.sin(reach), 700, 2400);
  const tilt = reach > 0.8 ? 0.24 : Math.asin(clamp((R - (focus - horizon)) / R, 0, 0.846));
  const cam: Camera = {
    x: W / 2,
    y: focus + R * Math.sin(tilt),
    R,
    lon: middle.lon,
    lat: middle.lat - (tilt * 180) / Math.PI,
  };
  const crown = cam.y - R;
  drawDot(g, 800, Math.max(crown - 60, 350 + top), 130, '#e8552d');
  drawGlobe(
    g,
    cam,
    PLUM_GLOBE,
    R > 850 ? world.fine : world.coarse,
    new Map(story.lit.map((iso) => [iso, 1])),
    world.centreOf,
  );

  const longest = Math.max(...legs.map((leg) => geoDistance(lonLat(leg.from), lonLat(leg.to))));
  const routes = uniqueRoutes(legs, clamp(longest * 0.24, 0.02, 0.3));
  // Everything on a short hop shrinks with it, or the plane would hide the trip.
  const width = clamp((longest * R) / 26, 4, routes.length > 5 ? 6 : 9);
  routes.forEach((route) => drawRoute(g, cam, route, { color: '#fff', width, shadow: '#2c0a1d' }));

  // Ends of the trip claim their names first; the rest take what is free.
  const taken: number[][] = [];
  const order = [end, start, ...places].filter(
    (p, i, all) => all.findIndex((q) => placeKey(q) === placeKey(p)) === i,
  );
  for (const place of order) {
    const at = lift(cam, place.lon, place.lat);
    if (at.seen) drawDot(g, at.x, at.y, width * 1.5, plum, '#fff');
  }
  const main = routes.reduce((a, b) => (b.span > a.span ? b : a));
  drawTraveller(g, cam, main, 0.56, clamp(longest * R * 0.4, 40, 118), plum);
  for (const place of order) {
    const at = lift(cam, place.lon, place.lat);
    if (!at.seen || at.x < 0 || at.x > W || at.y > sheet.foot - 90) continue;
    g.font = body(40, 700);
    const w = g.measureText(place.name).width;
    const x = clamp(at.x - w / 2, 40, W - 40 - w);
    const spot = [66, -34]
      .map((dy) => [x - 10, at.y + dy - 36, x + w + 10, at.y + dy + 10])
      .find((box) => !taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]));
    if (!spot) continue;
    taken.push(spot);
    drawText(g, place.name, x, spot[3] - 10, 40, '#fff', {
      face: (s) => body(s, 700),
      halo: { color: plum, width: 9 },
    });
  }

  drawText(g, story.title, MARGIN, 190 + top, 150, plum, { face: display, max: W - MARGIN * 2 });
  const km = legs.length === 1 ? legs[0].km : far * 6371;
  drawText(g, `${formatKm(km)} km from ${start.name}`, 76, 250 + top, 40, plum, { max: 580 });
  const flown = story.flights === legs.length ? 'flight' : 'leg';
  const extra = legs.length > 1 ? count(legs.length, flown) : '';
  drawText(g, [story.period, extra].filter(Boolean).join(', '), 76, 302 + top, 40, plum, { max: 580 });
  drawText(g, SITE, W - MARGIN, sheet.foot, 32, '#fff', { align: 'right', halo: { color: plum, width: 10 } });
}

/* ---------- Choosing and drawing ---------- */

const DESIGNS: Record<PosterId, (sheet: Sheet, story: ShareStory) => void> = {
  orbit,
  contrails,
  collection,
  departures,
  trip: oneTrip,
};

/** The designs this story has enough in it for, best first. */
export function availablePosters(story: ShareStory): PosterId[] {
  const legs = legsOf(story).length;
  if (story.kind === 'trip') return legs > 0 ? ['trip'] : [];
  const ids: PosterId[] = [];
  if (legs > 0 || story.countries.length > 0) ids.push('orbit');
  if (story.flights > 0) ids.push('contrails');
  if (story.countries.length > 0) ids.push('collection');
  if (story.flights > 0) ids.push('departures');
  return ids;
}

export async function renderPosterCanvas(
  id: PosterId,
  story: ShareStory,
  format: PosterFormat,
): Promise<HTMLCanvasElement> {
  if (!availablePosters(story).includes(id)) {
    throw new ShareStudioError('There is nothing to draw here yet');
  }
  const legs = legsOf(story);
  const names = [
    story.title,
    ...story.countries.map((c) => c.name),
    ...legs.flatMap((leg) => [leg.from.name, leg.to.name]),
  ].join('');
  const [world] = await Promise.all([
    loadStudioWorld(),
    loadStudioFonts([...new Set(names + 'Aa0,')].join('')),
    prepareRoutes(legs),
  ]);
  const { width, height } = FORMAT_SIZE[format];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) throw new ShareStudioError('Your browser could not create the image');
  const tall = format === 'story';
  DESIGNS[id](
    { g, W: width, H: height, top: tall ? 130 : 0, foot: tall ? height - 150 : height - 50, world },
    story,
  );
  return canvas;
}
