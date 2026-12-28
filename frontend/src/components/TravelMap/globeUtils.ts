import { geoDistance, geoInterpolate, type GeoProjection } from 'd3-geo';
import type { FlightJourney, TravelMode } from '../../types';
import { legFlightSeconds, STOP_PAUSE_SECONDS } from './useJourneyReplay';
import { legEndpoints, legMode } from '../FlightMap/routeUtils';
import { isAirborne, swellShare, travelEase } from '../FlightMap/flightMotion';
import {
  modeMedium,
  terrainWaypointsSync,
  type LonLat,
} from '../../lib/terrainRoute';

/**
 * A great-circle interpolator that follows a waypoint chain (terrain
 * routes, 2026-08-18): t maps to distance along the whole chain, so the
 * ship keeps constant speed through every corner it steers around.
 */
export function polylineInterpolate(
  points: LonLat[],
): (t: number) => [number, number] {
  const interpolators = [] as ((t: number) => [number, number])[];
  const lengths: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    interpolators.push(geoInterpolate(points[i - 1], points[i]));
    const d = geoDistance(points[i - 1], points[i]);
    lengths.push(d);
    total += d;
  }
  if (total === 0) return () => points[0];
  return (t: number) => {
    const target = Math.max(0, Math.min(1, t)) * total;
    let covered = 0;
    for (let i = 0; i < lengths.length; i++) {
      if (target <= covered + lengths[i] || i === lengths.length - 1) {
        const local = lengths[i] === 0 ? 0 : (target - covered) / lengths[i];
        return interpolators[i](Math.max(0, Math.min(1, local)));
      }
      covered += lengths[i];
    }
    return points[points.length - 1];
  };
}

/** d3 rotation, [lambda, phi]. The camera faces [-lambda, -phi]. */
export type GlobeRotation = [number, number];

export interface GlobeCamera {
  rotation: GlobeRotation;
  /** 1 = the whole globe in frame; multiplies the orthographic scale. */
  zoom: number;
}

export const MIN_GLOBE_ZOOM = 1;
/*
  8 → 24 (owner ask, 2026-08-18): the flat map allows 64, and at 8 a
  short drive or a coastal ferry never filled the globe's frame. The
  50m atlas stays legible well past this on the flat map already.

  24 → 40 (owner report, 2026-08-20): stop clustering asks the two maps
  to behave alike, and they could not - a city and its own airport sit
  about 7km apart, which is 11px at globe zoom 24 and so stayed merged
  forever, while the flat map separates them around zoom 45. The rule
  was always the same; only the reachable magnification differed. At 40
  the pair clears 18px and the globe splits them too.
*/
export const MAX_GLOBE_ZOOM = 40;

const DEG = 180 / Math.PI;

export function clampLat(value: number): number {
  return Math.max(-90, Math.min(90, value));
}

export function clampGlobeZoom(value: number): number {
  return Math.max(MIN_GLOBE_ZOOM, Math.min(MAX_GLOBE_ZOOM, value));
}

/** The point the camera is looking at, from its rotation. */
export function cameraCenter(rotation: GlobeRotation): [number, number] {
  return [-rotation[0], -rotation[1]];
}

/**
 * Whether a place is on the visible hemisphere.
 *
 * The raw orthographic projection function happily projects the far side of
 * the sphere onto the same disk (clipAngle only affects geoPath), so anything
 * positioned with `projection([lon, lat])` — markers, labels, the plane —
 * needs this check or it renders a mirror image of the hidden hemisphere.
 * A hair under 90° so nothing sits exactly on the rim.
 */
export function isOnVisibleSide(
  point: [number, number],
  center: [number, number],
): boolean {
  return geoDistance(point, center) < Math.PI / 2 - 0.01;
}

export interface TimelineSegment {
  from: [number, number];
  to: [number, number];
  interpolate: (t: number) => [number, number];
  /** Seconds into the journey when this leg takes off. */
  startS: number;
  /** Touchdown. */
  endS: number;
  /** End of the ground stop that follows (equals endS on the last leg). */
  pauseEndS: number;
  /** The leg's vehicle - a mixed trip swaps glyphs at each stop. */
  mode: TravelMode;
  /** This leg's own camera: close for a drive, wide for an ocean
      crossing - the globe's version of the flat replay's per-leg
      framing (owner, 2026-08-18). */
  zoomTarget: number;
  /** Cruise height as a share of the globe's radius; 0 on the ground. */
  peak: number;
}

export interface JourneyTimeline {
  segments: TimelineSegment[];
  totalS: number;
  /** Camera zoom that frames the journey's longest leg comfortably. */
  zoomTarget: number;
}

/**
 * The same clock the flat replay flies on — per-leg sqrt-distance seconds
 * with a ground stop at every intermediate airport — expressed as geographic
 * segments so the globe can sample the plane's position each frame.
 *
 * geoInterpolate gives the great-circle track, which is the whole reason the
 * globe exists: the flat map's screen-space quadratic arcs are wrong on a
 * sphere, both in shape and in where the horizon should cut them.
 */
/*
  Frame a leg's span at roughly a third of the visible disk: 60° of
  great-circle arc across a 180° hemisphere. Clamped so a short hop
  never slams into the ground and a transpacific haul never zooms out
  past the whole globe.
*/
function zoomForLegDeg(legDeg: number): number {
  return clampGlobeZoom(
    Math.max(1.15, Math.min(MAX_GLOBE_ZOOM, 60 / Math.max(legDeg, 0.4))),
  );
}

export function buildJourneyTimeline(
  journey: FlightJourney,
): JourneyTimeline | null {
  const legs = [...(journey.legs ?? [])].sort((a, b) => a.legOrder - b.legOrder);
  const segments: TimelineSegment[] = [];
  let t = 0;
  let maxLegDeg = 0;

  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i];
    const endpoints = legEndpoints(leg);
    if (!endpoints) continue;
    const { departure: dep, arrival: arr } = endpoints;
    // Postgres numerics arrive as strings; d3 wants numbers.
    const from: [number, number] = [Number(dep.longitude), Number(dep.latitude)];
    const to: [number, number] = [Number(arr.longitude), Number(arr.latitude)];
    if (!from.every(Number.isFinite) || !to.every(Number.isFinite)) continue;

    const flight = legFlightSeconds(Number(leg.distanceKm) || 0);
    const isLast = i === legs.length - 1;
    // Surface legs follow their terrain route when the router has one -
    // the globe ship rounds the same capes the flat map's does.
    const medium = modeMedium(legMode(leg));
    const waypoints = medium ? terrainWaypointsSync(from, to, medium) : null;
    // The framing span is the leg's widest reach: a terrain detour can
    // swing far outside the endpoints' own chord, and the camera must
    // hold all of it (owner report, 2026-08-18).
    let legDeg = geoDistance(from, to) * DEG;
    if (waypoints) {
      for (const point of waypoints) {
        legDeg = Math.max(
          legDeg,
          geoDistance(from, point) * DEG,
          geoDistance(point, to) * DEG,
        );
      }
    }
    segments.push({
      from,
      to,
      interpolate: waypoints
        ? polylineInterpolate(waypoints)
        : geoInterpolate(from, to),
      startS: t,
      endS: t + flight,
      pauseEndS: t + flight + (isLast ? 0 : STOP_PAUSE_SECONDS),
      mode: legMode(leg),
      zoomTarget: zoomForLegDeg(legDeg),
      peak: isAirborne(legMode(leg))
        ? flightPeak(from, to)
        : 0,
    });
    t = segments[segments.length - 1].pauseEndS;
    maxLegDeg = Math.max(maxLegDeg, legDeg);
  }

  if (segments.length === 0) return null;

  // The journey-wide target frames the LONGEST leg - the safe wide shot
  // the camera starts from; each segment then carries its own closer
  // target (owner, 2026-08-18: the globe now swoops per leg too).
  const zoomTarget = zoomForLegDeg(maxLegDeg);

  return { segments, totalS: t, zoomTarget };
}

export interface PlaneFrame {
  position: [number, number];
  /** A point slightly ahead on the track — projected, it gives the bearing. */
  ahead: [number, number];
  /** The flat map's altitude illusion: 1 on the ground, 1.9 at cruise. */
  altitude: number;
  /** Everything flown so far, sampled for the contrail. */
  trail: [number, number][];
  /** True once the journey is complete and the plane is parked. */
  done: boolean;
  /** The current leg's vehicle - the glyph the globe should draw. */
  mode: TravelMode;
  /** The current leg's own camera zoom - the globe swoops per leg. */
  zoomTarget: number;
  /** Which leg, and how far along it (0-1, already eased). */
  legIndex: number;
  flown: number;
  /** Seconds since each leg landed; negative while it has not. */
  sinceLanding: number[];
}

/** Points per leg for the contrail. Coarse is fine — geoPath resamples. */
const TRAIL_SAMPLES = 24;

function sampleArc(
  interpolate: (t: number) => [number, number],
  upTo: number,
  out: [number, number][],
): void {
  for (let i = 0; i <= TRAIL_SAMPLES; i++) {
    out.push(interpolate((i / TRAIL_SAMPLES) * upTo));
  }
}

/** Same shape as the flat map's altitude keyframes: grow, hold, shrink. */
function altitudeAt(fraction: number, swell: number): number {
  if (fraction < swell) return 1 + 0.9 * (fraction / swell);
  if (fraction < 1 - swell) return 1.9;
  return 1.9 - 0.9 * ((fraction - (1 - swell)) / swell);
}

/** Where the plane is `t` seconds into the journey. */
export function samplePlaneFrame(
  timeline: JourneyTimeline,
  t: number,
): PlaneFrame {
  const { segments } = timeline;
  const trail: [number, number][] = [];
  const last = segments[segments.length - 1];
  const sinceLanding = segments.map((seg) => t - seg.endS);

  for (const [legIndex, seg] of segments.entries()) {
    if (t < seg.endS) {
      // Under way on this leg. Every vehicle swells to cruise size
      // mid-leg - the "altitude" is a visibility device, and a train
      // held at ground size was invisible (owner, 2026-08-18).
      const clock = Math.max(0, (t - seg.startS) / (seg.endS - seg.startS));
      const f = travelEase(seg.mode, clock);
      sampleArc(seg.interpolate, f, trail);
      return {
        position: seg.interpolate(f),
        ahead: seg.interpolate(Math.min(f + 0.01, 1.001)),
        altitude: altitudeAt(clock, swellShare(seg.mode)),
        trail,
        done: false,
        mode: seg.mode,
        zoomTarget: seg.zoomTarget,
        legIndex,
        flown: f,
        sinceLanding,
      };
    }
    sampleArc(seg.interpolate, 1, trail);
    if (t < seg.pauseEndS) {
      // On the ground at an intermediate stop. Halfway through the
      // pause the camera starts breathing toward the NEXT leg's
      // framing, so the glide lands as the vehicle departs - the
      // flat replay's mid-pause re-aim, spherical edition.
      const next = segments[legIndex + 1];
      const midPause = seg.endS + (seg.pauseEndS - seg.endS) / 2;
      return {
        position: seg.to,
        ahead: seg.interpolate(1.001),
        altitude: 1,
        trail,
        done: false,
        mode: seg.mode,
        zoomTarget: next && t >= midPause ? next.zoomTarget : seg.zoomTarget,
        legIndex,
        flown: 1,
        sinceLanding,
      };
    }
  }

  // Journey complete: parked at the destination.
  return {
    position: last.to,
    ahead: last.interpolate(1.001),
    altitude: 1,
    trail,
    done: t >= timeline.totalS,
    mode: last.mode,
    zoomTarget: last.zoomTarget,
    legIndex: segments.length - 1,
    flown: 1,
    sinceLanding,
  };
}

/**
 * Ease the camera toward a target point on the sphere.
 *
 * The chase runs along the great circle between where the camera looks now
 * and where the plane is — geoInterpolate is d3's spherical interpolation, so
 * this is a slerp without needing versor. The exponential form makes the
 * easing frame-rate independent: the camera covers the same fraction of the
 * remaining distance per second regardless of dt.
 */
export function chaseCamera(
  camera: GlobeCamera,
  target: [number, number],
  zoomTarget: number,
  dtSeconds: number,
  /*
    3.2 is the replay's cameraman-trail. The search flight passes a brisker
    rate so a worst-case antipodal landing still finishes inside the airport
    ping's on-screen lifetime.
  */
  rate = 3.2,
): GlobeCamera {
  const alpha = 1 - Math.exp(-dtSeconds * rate);
  const current = cameraCenter(camera.rotation);
  let next = geoInterpolate(current, target)(alpha);
  // Antipodal points have no unique great circle; snap rather than NaN.
  if (!Number.isFinite(next[0]) || !Number.isFinite(next[1])) next = target;
  return {
    rotation: [-next[0], clampLat(-next[1])],
    zoom: camera.zoom + (zoomTarget - camera.zoom) * alpha,
  };
}

export interface GlobeStage {
  /** Screen centre and radius of the planet. */
  x: number;
  y: number;
  radius: number;
  /** Where the camera looks, [lon, lat]. */
  center: [number, number];
}

/** The stage a d3 orthographic projection is set to. */
export function stageOf(projection: GeoProjection): GlobeStage {
  const [x, y] = projection.translate();
  const [lon, lat] = projection.rotate();
  return { x, y, radius: projection.scale(), center: cameraCenter([lon, lat]) };
}

/** How far a climb leans up the screen; straight down it would not show. */
const CLIMB_LEAN = 0.7;

/**
 * Place a point that may be above the ground.
 *
 * d3's projection only knows the surface. This is the same orthographic view
 * with a height, plus a slight lean so a plane right under the camera still
 * visibly leaves its shadow. `seen` is false once the planet is in the way.
 */
export function placeOnGlobe(
  stage: GlobeStage,
  [lon, lat]: [number, number],
  height = 0,
): { x: number; y: number; seen: boolean } {
  const l = (lon - stage.center[0]) / DEG;
  const p = lat / DEG;
  const p0 = stage.center[1] / DEG;
  const x = Math.cos(p) * Math.sin(l);
  const y =
    Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l);
  const z =
    Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
  const up = 1 + height;
  return {
    x: stage.x + stage.radius * x * up,
    y: stage.y - stage.radius * (y * up + height * CLIMB_LEAN),
    seen: z > 0 || Math.hypot(x, y) * up > 1,
  };
}

/** Height along a leg, zero at both airports. */
export const heightAt = (segment: TimelineSegment, f: number): number =>
  segment.peak * Math.sin(Math.PI * Math.max(0, Math.min(1, f)));

/** Cruise height of a flight, as a share of the planet's radius. */
export const flightPeak = (from: [number, number], to: [number, number]): number =>
  Math.min(geoDistance(from, to) * 0.27, 0.3);

/** Routes at rest keep lower than one being shown, or many turn to loops. */
export const RESTING_LIFT = 0.5;

/** A stretch of a track as an SVG path, broken where the planet hides it. */
export function arcPath(
  stage: GlobeStage,
  at: (f: number) => [number, number],
  peak: number,
  from = 0,
  to = 1,
  detail = 40,
): string {
  let d = '';
  let drawing = false;
  const steps = Math.max(2, Math.ceil(detail * (to - from)));
  for (let i = 0; i <= steps; i++) {
    const f = from + ((to - from) * i) / steps;
    const point = placeOnGlobe(stage, at(f), peak * Math.sin(Math.PI * f));
    if (point.seen) {
      d += `${drawing ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    }
    drawing = point.seen;
  }
  return d;
}

export interface GlobeFraming {
  center: [number, number];
  zoom: number;
}

/**
 * Frame a search landing: the globe's answer to the flat map's
 * `fitToPoints` on a country's bounding box.
 *
 * Zoom comes from the box diagonal's angular extent — the same
 * ~60°-of-hemisphere framing the replay uses for a journey's longest leg —
 * clamped so Malta never slams into the ground (7, matching flat's maxZoom)
 * and a continental country never zooms out past the whole globe (1.15).
 * The center is the great-circle midpoint of the diagonal, which mirrors
 * flat's box-midpoint behaviour and survives antimeridian boxes because the
 * math never leaves the sphere.
 *
 * No box means a point target (an airport): land close at a fixed zoom —
 * a point has nothing a tighter frame could crop.
 */
export function searchFraming(
  box: [[number, number], [number, number]] | undefined,
  fallbackCenter: [number, number],
): GlobeFraming {
  if (!box) return { center: fallbackCenter, zoom: 5 };
  const extentDeg = Math.max(geoDistance(box[0], box[1]) * DEG, 1);
  let center = geoInterpolate(box[0], box[1])(0.5);
  // Antipodal corners have no unique midpoint; the search centroid is fine.
  if (!Number.isFinite(center[0]) || !Number.isFinite(center[1])) {
    center = fallbackCenter;
  }
  return {
    center,
    zoom: clampGlobeZoom(Math.max(1.15, Math.min(7, 60 / extentDeg))),
  };
}

/** How far from the middle of the view a stop still counts as in sight. */
const IN_SIGHT_DEG = 50;
/** A trip spanning less of the free width than this is brought closer. */
const LEGIBLE_SHARE = 0.45;
/** Close enough for a city-to-city drive, with whole countries still in view. */
const MAX_JOURNEY_ZOOM = 14;

/** The middle of a set of places on the ball, and how far the farthest is. */
export function spreadOf(points: [number, number][]): {
  center: [number, number];
  reachDeg: number;
} {
  // Midpoint of the two places farthest apart: an average leans toward
  // wherever most stops are and lets the odd one out fall over the edge.
  let pair: [[number, number], [number, number]] = [points[0], points[0]];
  let widest = 0;
  for (const a of points) {
    for (const b of points) {
      const apart = geoDistance(a, b);
      if (apart > widest) {
        widest = apart;
        pair = [a, b];
      }
    }
  }
  const middle = geoInterpolate(pair[0], pair[1])(0.5);
  const center = middle.every(Number.isFinite) ? middle : points[0];
  return {
    center,
    reachDeg: Math.max(...points.map((p) => geoDistance(center, p))) * DEG,
  };
}

/**
 * Where the camera must go to show a whole journey, or null when it is
 * already in sight: choosing a route is looking, not being taken somewhere.
 * `roomPx` is the free half-width around the middle of the view.
 */
export function journeyFraming(
  camera: GlobeCamera,
  points: [number, number][],
  baseRadius: number,
  roomPx: number,
): GlobeFraming | null {
  if (points.length < 2) return null;
  const from = cameraCenter(camera.rotation);
  const { center, reachDeg } = spreadOf(points);
  const scale = baseRadius * camera.zoom;
  const inSight = points.every((point) => {
    const away = geoDistance(from, point);
    return away * DEG < IN_SIGHT_DEG && Math.sin(away) * scale < roomPx;
  });
  const isLegible = 2 * Math.sin(Math.min(reachDeg, 90) / DEG) * scale >
    LEGIBLE_SHARE * 2 * roomPx;
  if (inSight && isLegible) return null;
  // 0.72: the arcs rise off the ball, and stop names need a margin.
  const zoom =
    reachDeg >= 89
      ? MIN_GLOBE_ZOOM
      : (roomPx * 0.72) / (baseRadius * Math.sin(Math.max(reachDeg, 1) / DEG));
  return { center, zoom: clampGlobeZoom(Math.min(zoom, MAX_JOURNEY_ZOOM)) };
}

/**
 * The side of the planet that shows the most of these points. Tried on a
 * grid rather than averaged: an average of Lisbon and Auckland is nowhere,
 * and longitudes cannot be averaged across the date line at all.
 */
export function bestView(points: [number, number][]): { lon: number; lat: number } {
  let best = { lon: 15, lat: 25 };
  let bestScore = -Infinity;
  for (let lat = -40; lat <= 60; lat += 10) {
    for (let lon = -180; lon < 180; lon += 10) {
      let score = 0;
      for (const point of points) {
        const up = Math.cos(geoDistance(point, [lon, lat]));
        score += up > 0.12 ? 1 + up : 0;
      }
      if (score > bestScore) {
        bestScore = score;
        best = { lon, lat };
      }
    }
  }
  return points.length ? best : { lon: 15, lat: 25 };
}
