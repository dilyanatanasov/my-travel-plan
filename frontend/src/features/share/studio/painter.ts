import {
  geoArea,
  geoAzimuthalEqualArea,
  geoCentroid,
  geoDistance,
  geoInterpolate,
  geoOrthographic,
  geoPath,
  type GeoPermissibleObjects,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import {
  fallbackCentroids,
  nameToAlpha3,
  numericToAlpha3,
} from '../../../components/TravelMap/isoCodes';
import { polylineInterpolate } from '../../../components/TravelMap/globeUtils';
import { drawVehicleSprite, HALO_WIDTH, PLANE_PATH } from '../../../lib/planeSprite';
import { ensureTerrainWaypoints, modeMedium, terrainWaypointsSync } from '../../../lib/terrainRoute';
import { loadWorldAtlas, loadWorldAtlasCoarse } from '../../../lib/worldAtlas';
import type { LonLatTuple } from '../../../types';
import type { StoryLeg, StoryPlace } from './types';

type Ctx = CanvasRenderingContext2D;

/* ---------- Small maths ---------- */

const RAD = Math.PI / 180;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const formatKm = (n: number) => Math.round(n).toLocaleString('en-GB');
export const lonLat = (p: StoryPlace): LonLatTuple => [p.lon, p.lat];
export const placeKey = (p: StoryPlace) => `${p.lon.toFixed(2)},${p.lat.toFixed(2)}`;

/* ---------- The world ---------- */

export interface StudioCountry {
  iso3: string | null;
  feature: Feature;
  /** Every ring as points on a unit ball: x, y, z, x, y, z... */
  rings: Float64Array[];
}

export interface StudioWorld {
  /** 110m: quick enough to redraw for every frame of a film. */
  coarse: StudioCountry[];
  /** 50m: every microstate, for stills. */
  fine: StudioCountry[];
  /** Where a country is, including the ones the coarse world leaves out. */
  centreOf: (iso3: string) => LonLatTuple | null;
}

function toRings(shape: Feature['geometry']): Float64Array[] {
  const polygons =
    shape.type === 'Polygon'
      ? [shape.coordinates]
      : shape.type === 'MultiPolygon'
        ? shape.coordinates
        : [];
  return polygons.flat().map((ring) => {
    const out = new Float64Array(ring.length * 3);
    ring.forEach(([lon, lat], i) => {
      const across = Math.cos(lat * RAD);
      out[i * 3] = across * Math.cos(lon * RAD);
      out[i * 3 + 1] = across * Math.sin(lon * RAD);
      out[i * 3 + 2] = Math.sin(lat * RAD);
    });
    return out;
  });
}

function toCountries(atlas: unknown): StudioCountry[] {
  const topology = atlas as Topology<{ countries: GeometryCollection }>;
  const collection = feature(topology, topology.objects.countries) as FeatureCollection;
  return collection.features.map((item) => ({
    iso3:
      numericToAlpha3[String(parseInt(String(item.id ?? ''), 10))] ??
      nameToAlpha3[(item.properties as { name?: string } | null)?.name ?? ''] ??
      null,
    feature: item,
    rings: toRings(item.geometry),
  }));
}

/** Canvas text does not wait for webfonts, so ask for every face by name. */
export async function loadStudioFonts(sample = 'Aa0'): Promise<void> {
  await Promise.all(
    [display(40), body(20, 600), body(20, 700)].map((font) =>
      document.fonts.load(font, sample).catch(() => undefined),
    ),
  );
}

let world: Promise<StudioWorld> | null = null;

export async function loadStudioWorld(): Promise<StudioWorld> {
  world ??= Promise.all([loadWorldAtlasCoarse(), loadWorldAtlas()])
    .then(([coarseAtlas, fineAtlas]) => {
      const fine = toCountries(fineAtlas);
      const centres = new Map<string, LonLatTuple | null>();
      return {
        coarse: toCountries(coarseAtlas),
        fine,
        centreOf: (iso3: string) => {
          if (!centres.has(iso3)) {
            const found = fine.find((c) => c.iso3 === iso3);
            centres.set(
              iso3,
              found ? geoCentroid(found.feature) : (fallbackCentroids[iso3] ?? null),
            );
          }
          return centres.get(iso3) ?? null;
        },
      };
    })
    .catch((error) => {
      world = null;
      throw error;
    });
  const [loaded] = await Promise.all([world, loadStudioFonts()]);
  return loaded;
}

/* ---------- Text ---------- */

export const display = (size: number) => `400 ${size}px Caprasimo, Georgia, serif`;
export const body = (size: number, weight = 600) =>
  `${weight} ${size}px Figtree, system-ui, -apple-system, "Segoe UI", sans-serif`;

/** `y` is always the baseline; long text shrinks to `max` pixels. */
export function drawText(
  g: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  opts: {
    face?: (size: number) => string;
    align?: CanvasTextAlign;
    max?: number;
    halo?: { color: string; width: number };
  } = {},
): number {
  const { face = body, align = 'left', max = Infinity, halo } = opts;
  g.textBaseline = 'alphabetic';
  g.textAlign = align;
  g.font = face(size);
  let width = g.measureText(text).width;
  if (width > max) {
    g.font = face(Math.max(12, Math.floor((size * max) / width)));
    width = g.measureText(text).width;
  }
  if (halo) {
    g.lineJoin = 'round';
    g.strokeStyle = halo.color;
    g.lineWidth = halo.width;
    g.strokeText(text, x, y);
  }
  g.fillStyle = fill;
  g.fillText(text, x, y);
  g.textAlign = 'left';
  return width;
}

/* ---------- Globe ---------- */

export interface Camera {
  x: number;
  y: number;
  /** Radius of the planet, in canvas pixels. */
  R: number;
  lon: number;
  lat: number;
}

export interface GlobePalette {
  sea: string;
  land: string;
  line: string;
  visited: string;
  /** Darkness at the limb away from the light. */
  shade: string;
  /** "r,g,b" of the air around the planet. */
  glow?: string;
  lineWidth: number;
}

export const TEAL_GLOBE: GlobePalette = {
  sea: '#17595a',
  land: '#f2e2c6',
  line: '#cdb893',
  visited: '#ee8048',
  shade: 'rgba(4,34,36,.42)',
  glow: '150,226,214',
  lineWidth: 1.6,
};
/** Trips: a warm planet under a peach sky. */
export const PLUM_GLOBE: GlobePalette = {
  sea: '#7a2f4f',
  land: '#a8486a',
  line: '#8f3a5b',
  visited: '#ffd9a0',
  shade: 'rgba(50,8,34,.45)',
  lineWidth: 1.4,
};
export const TEAL_SKY = ['#0b3133', '#1c6a68'] as const;
export const INK_TEAL = '#0f3d3e';
export const CREAM = '#fffaf0';
export const MIST = '#cfe6de';

/** Project a point at a height above the ground; `seen` is false behind the planet. */
export function lift(cam: Camera, lon: number, lat: number, alt = 0) {
  const l = (lon - cam.lon) * RAD;
  const p = lat * RAD;
  const p0 = cam.lat * RAD;
  const r = cam.R * (1 + alt);
  const x = Math.cos(p) * Math.sin(l);
  const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l);
  const z = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
  return {
    x: cam.x + r * x,
    y: cam.y - r * y,
    seen: z > 0 || Math.hypot(x, y) * (1 + alt) > 1,
  };
}

/**
 * The angle that shows the most of these places, as close as it can stay to
 * the one asked for: seen from the north, New York and Tokyo share a globe.
 */
export function faceAll(cam: Camera, places: StoryPlace[]): Camera {
  let best = cam;
  let bestScore = Infinity;
  const aim: LonLatTuple = [cam.lon, cam.lat];
  const consider = (lon: number, lat: number) => {
    // A place right on the rim is as good as hidden.
    const hidden = places.filter((p) => geoDistance(lonLat(p), [lon, lat]) > 1.4).length;
    const score = hidden * 10 + geoDistance(aim, [lon, lat]);
    if (score < bestScore) {
      bestScore = score;
      best = { ...cam, lon, lat };
    }
  };
  consider(cam.lon, cam.lat);
  for (let lat = -60; lat <= 70; lat += 10) {
    for (let lon = -180; lon < 180; lon += 10) consider(lon, lat);
  }
  return best;
}

/**
 * Pull the camera back, and nudge it, until everything that shows of these
 * routes is inside the box. Without it a long arc climbs off the paper.
 */
export function keepInside(
  cam: Camera,
  routes: Route[],
  box: { left: number; top: number; right: number; bottom: number },
): Camera {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const unit = { ...cam, x: 0, y: 0, R: 1 };
  for (const route of routes) {
    for (let i = 0; i <= 24; i++) {
      const q = route.at(i / 24);
      const p = lift(unit, q.lon, q.lat, q.alt);
      if (!p.seen) continue;
      [x0, y0, x1, y1] = [Math.min(x0, p.x), Math.min(y0, p.y), Math.max(x1, p.x), Math.max(y1, p.y)];
    }
  }
  if (x1 < x0) return cam;
  const R = Math.min(
    cam.R,
    (box.right - box.left) / Math.max(x1 - x0, 0.01),
    (box.bottom - box.top) / Math.max(y1 - y0, 0.01),
  );
  return {
    ...cam,
    R,
    x: clamp(cam.x, box.left - x0 * R, box.right - x1 * R),
    y: clamp(cam.y, box.top - y0 * R, box.bottom - y1 * R),
  };
}

export function skyGradient(g: Ctx, width: number, height: number, stops: readonly string[]) {
  const sky = g.createLinearGradient(0, 0, 0, height);
  stops.forEach((color, i) => sky.addColorStop(i / Math.max(stops.length - 1, 1), color));
  g.fillStyle = sky;
  g.fillRect(0, 0, width, height);
}

export function drawDot(g: Ctx, x: number, y: number, r: number, fill: string, ring?: string) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  if (!ring) return;
  g.strokeStyle = ring;
  g.lineWidth = r * 0.45;
  g.stroke();
}

/**
 * Outline a country. One wholly on this side of the planet only needs its
 * points turned, which is most of the work of a film frame saved; d3 is left
 * with the few the horizon cuts through. Returns false when nothing is seen.
 */
function traceCountry(
  g: Ctx,
  cam: Camera,
  country: StudioCountry,
  viaD3: (shape: GeoPermissibleObjects) => void,
): boolean {
  const [sinLon, cosLon] = [Math.sin(cam.lon * RAD), Math.cos(cam.lon * RAD)];
  const [sinLat, cosLat] = [Math.sin(cam.lat * RAD), Math.cos(cam.lat * RAD)];
  let front = false;
  let back = false;
  for (const ring of country.rings) {
    for (let i = 0; i < ring.length; i += 3) {
      const facing = cosLat * (ring[i] * cosLon + ring[i + 1] * sinLon) + sinLat * ring[i + 2];
      if (facing > 0) front = true;
      else back = true;
    }
    if (front && back) break;
  }
  if (!front) return false;
  if (back) {
    viaD3(country.feature as GeoPermissibleObjects);
    return true;
  }
  for (const ring of country.rings) {
    for (let i = 0; i < ring.length; i += 3) {
      const depth = ring[i] * cosLon + ring[i + 1] * sinLon;
      const x = cam.x + cam.R * (ring[i + 1] * cosLon - ring[i] * sinLon);
      const y = cam.y - cam.R * (cosLat * ring[i + 2] - sinLat * depth);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  }
  return true;
}

/**
 * The planet. `lit` maps a country to how lit it is, 0 to 1. A lit country
 * the coarse world leaves out (Malta, Singapore) is drawn as a dot, so no
 * country someone counted is missing from their picture.
 */
export function drawGlobe(
  g: Ctx,
  cam: Camera,
  palette: GlobePalette,
  countries: StudioCountry[],
  lit: ReadonlyMap<string, number>,
  centreOf: StudioWorld['centreOf'],
) {
  const projection = geoOrthographic()
    .translate([cam.x, cam.y])
    .scale(cam.R)
    .rotate([-cam.lon, -cam.lat])
    .clipAngle(90)
    .precision(0.6);
  const path = geoPath(projection, g);
  const disc = () => {
    g.beginPath();
    g.arc(cam.x, cam.y, cam.R, 0, Math.PI * 2);
  };

  if (palette.glow) {
    const reach = cam.R + Math.min(cam.R * 0.14, 110);
    const air = g.createRadialGradient(cam.x, cam.y, cam.R * 0.98, cam.x, cam.y, reach);
    air.addColorStop(0, `rgba(${palette.glow},.38)`);
    air.addColorStop(1, `rgba(${palette.glow},0)`);
    g.fillStyle = air;
    g.beginPath();
    g.arc(cam.x, cam.y, reach, 0, Math.PI * 2);
    g.fill();
  }
  disc();
  g.fillStyle = palette.sea;
  g.fill();

  g.lineJoin = 'round';
  g.beginPath();
  for (const country of countries) traceCountry(g, cam, country, path);
  g.fillStyle = palette.land;
  g.fill();
  g.strokeStyle = palette.line;
  g.lineWidth = palette.lineWidth;
  g.stroke();

  const drawn = new Set<string>();
  for (const country of countries) {
    const { iso3 } = country;
    if (!iso3) continue;
    drawn.add(iso3);
    const on = lit.get(iso3) ?? 0;
    if (on <= 0) continue;
    g.beginPath();
    if (!traceCountry(g, cam, country, path)) continue;
    g.globalAlpha = on;
    g.fillStyle = palette.visited;
    g.fill();
    g.strokeStyle = palette.sea;
    g.lineWidth = palette.lineWidth * 1.4;
    g.stroke();
  }
  for (const [iso3, on] of lit) {
    if (on <= 0 || drawn.has(iso3)) continue;
    const centre = centreOf(iso3);
    const at = centre && lift(cam, centre[0], centre[1]);
    if (!at?.seen) continue;
    g.globalAlpha = on;
    drawDot(g, at.x, at.y, palette.lineWidth * 3.6, palette.visited, palette.sea);
  }
  g.globalAlpha = 1;

  // One light, top left: the far limb falls into shade.
  const { x, y, R } = cam;
  const shade = g.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.3, x, y, R);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, palette.shade);
  disc();
  g.fillStyle = shade;
  g.fill();
}

/* ---------- One country as a shape ---------- */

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

/** That shape and the projection that sets it in a box. */
export function fitCountry(
  feature: Feature,
  { x, y, w, h }: { x: number; y: number; w: number; h: number },
) {
  const shape = mainland(feature);
  const [lon, lat] = geoCentroid(shape);
  // Malta drawn as big as France is only its map's straight edges.
  const inset = geoArea(shape) < 3e-5 ? w * 0.22 : 0;
  const projection = geoAzimuthalEqualArea()
    .rotate([-lon, -lat])
    .fitExtent(
      [
        [x + inset, y + inset],
        [x + w - inset, y + h - inset],
      ],
      shape,
    );
  return { shape, projection };
}

/* ---------- Routes ---------- */

export interface RoutePoint {
  lon: number;
  lat: number;
  alt: number;
}

export interface Route {
  leg: StoryLeg;
  at: (t: number) => RoutePoint;
  /** Great-circle radians between the ends. */
  span: number;
}

/**
 * Fetch the roads and sea lanes land legs follow. Capped: a route the
 * planner is still working on is drawn straight, as the map does.
 */
export async function prepareRoutes(legs: StoryLeg[], capMs = 5000): Promise<void> {
  const jobs = legs.flatMap((leg) => {
    const medium = modeMedium(leg.mode);
    return medium
      ? [ensureTerrainWaypoints(lonLat(leg.from), lonLat(leg.to), medium).catch(() => null)]
      : [];
  });
  if (jobs.length === 0) return;
  await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, capMs))]);
}

/** Planes climb off the globe; everything else stays on its road or water. */
export function routeOf(leg: StoryLeg, peak?: number): Route {
  const from = lonLat(leg.from);
  const to = lonLat(leg.to);
  const span = geoDistance(from, to);
  const medium = modeMedium(leg.mode);
  const waypoints = medium ? terrainWaypointsSync(from, to, medium) : null;
  const way =
    waypoints && waypoints.length > 1 ? polylineInterpolate(waypoints) : geoInterpolate(from, to);
  const top = medium ? 0 : (peak ?? clamp(span * 0.27, 0.025, 0.3));
  return {
    leg,
    span,
    at: (t) => {
      const [lon, lat] = way(t);
      return { lon, lat, alt: top * Math.sin(Math.PI * t) };
    },
  };
}

const ARC_STEPS = 48;

export function drawRoute(
  g: Ctx,
  cam: Camera,
  route: Route,
  o: {
    color: string;
    width: number;
    shadow?: string;
    /** Draw only this much of it, tail thinning out. */
    upTo?: number;
    fade?: boolean;
    alpha?: number;
  },
) {
  const { upTo = 1, alpha = 1 } = o;
  if (upTo <= 0) return;
  const flying = route.leg.mode === 'flight';
  const run = (raised: boolean) =>
    Array.from({ length: ARC_STEPS + 1 }, (_, i) => {
      const q = route.at((i / ARC_STEPS) * upTo);
      return lift(cam, q.lon, q.lat, raised ? q.alt : 0.001);
    });
  /** One stroke per visible stretch: hundreds of routes stay cheap. */
  const trace = (points: ReturnType<typeof run>) => {
    g.beginPath();
    let down = false;
    for (const p of points) {
      if (!p.seen) down = false;
      else if (down) g.lineTo(p.x, p.y);
      else {
        g.moveTo(p.x, p.y);
        down = true;
      }
    }
    g.stroke();
  };

  g.lineJoin = 'round';
  g.lineCap = 'butt';
  if (o.shadow && flying) {
    g.globalAlpha = 0.35 * alpha;
    g.strokeStyle = o.shadow;
    g.lineWidth = o.width * 1.1;
    trace(run(false));
  }
  g.lineCap = 'round';
  g.strokeStyle = o.color;
  g.lineWidth = o.width;
  const points = run(true);
  if (!flying) {
    g.globalAlpha = alpha;
    g.setLineDash(route.leg.mode === 'ferry' ? [o.width * 2.6, o.width * 2.2] : [0.1, o.width * 2.1]);
    trace(points);
    g.setLineDash([]);
  } else if (o.fade) {
    // Butt caps, or overlapping see-through ends would show as beads.
    g.lineCap = 'butt';
    for (let i = 0; i < ARC_STEPS; i += 4) {
      g.globalAlpha = alpha * mix(0.25, 1, (i + 4) / ARC_STEPS);
      trace(points.slice(i, i + 5));
    }
  } else {
    g.globalAlpha = alpha;
    trace(points);
  }
  g.globalAlpha = 1;
}

let planeShape: Path2D | null = null;

/** The app's plane as a solid silhouette, nose along `angle`. */
export function drawPlane(
  g: Ctx,
  x: number,
  y: number,
  angle: number,
  size: number,
  fill: string,
  halo?: string,
) {
  planeShape ??= new Path2D(PLANE_PATH);
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(size / 24, size / 24);
  g.translate(-12, -12);
  if (halo) {
    g.lineJoin = 'round';
    g.strokeStyle = halo;
    g.lineWidth = HALO_WIDTH;
    g.stroke(planeShape);
  }
  g.fillStyle = fill;
  g.fill(planeShape);
  g.restore();
}

/** Whoever is travelling this route, `t` of the way; a plane leaves its shadow on the ground. */
export function drawTraveller(
  g: Ctx,
  cam: Camera,
  route: Route,
  t: number,
  size: number,
  halo: string,
  timeMs = 0,
) {
  const q = route.at(t);
  const p = lift(cam, q.lon, q.lat, q.alt);
  if (!p.seen) return;
  const before = route.at(Math.max(0, t - 0.004));
  const after = route.at(Math.min(1, t + 0.004));
  const m = lift(cam, before.lon, before.lat, before.alt);
  const n = lift(cam, after.lon, after.lat, after.alt);
  const angle = Math.atan2(n.y - m.y, n.x - m.x);
  if (route.leg.mode !== 'flight') {
    const { x, y } = p;
    drawVehicleSprite(g, route.leg.mode, { x, y, angle, scale: size / 24, fill: '#fff', outline: halo, timeMs });
    return;
  }
  const ground = lift(cam, q.lon, q.lat);
  if (ground.seen) {
    g.globalAlpha = 0.28;
    drawPlane(g, ground.x, ground.y, angle, size * 0.8, '#000');
    g.globalAlpha = 1;
  }
  drawPlane(g, p.x, p.y, angle, size, '#fff', halo);
}

/** Out and back is one line on the map. */
export function uniqueRoutes(legs: StoryLeg[], peak?: number): Route[] {
  const seen = new Set<string>();
  const routes: Route[] = [];
  for (const leg of legs) {
    const key = `${[placeKey(leg.from), placeKey(leg.to)].sort().join('|')}|${leg.mode}`;
    if (seen.has(key)) continue;
    seen.add(key);
    routes.push(routeOf(leg, peak));
  }
  return routes;
}

export function uniquePlaces(legs: StoryLeg[]): StoryPlace[] {
  const places = new Map<string, StoryPlace>();
  for (const leg of legs) {
    for (const p of [leg.from, leg.to]) places.set(placeKey(p), p);
  }
  return [...places.values()];
}
