import type { TravelMode } from '../../types';

/**
 * How a flight moves, shared by the flat map and the globe: it gathers speed,
 * climbs away from its own shadow, and slows down to land. Leg durations are
 * untouched, so the replay clock and its audio stay in step. Anything on the
 * ground or the water casts no shadow and holds one speed between setting off
 * and arriving.
 */

export const isAirborne = (mode: TravelMode): boolean => mode === 'flight';

/** Fraction of the way flown at a fraction of the leg's time. */
export function flightEase(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

/** Share of the leg spent picking up speed, and again slowing down. */
const RAMP: Record<Exclude<TravelMode, 'flight'>, number> = {
  train: 0.3,
  bus: 0.2,
  car: 0.14,
  ferry: 0.36,
};

/** Fraction of the way covered at a fraction of the leg's time, by any mode. */
export function travelEase(mode: TravelMode, t: number): number {
  if (mode === 'flight') return flightEase(t);
  const u = Math.max(0, Math.min(1, t));
  const ramp = RAMP[mode];
  const topSpeed = 1 / (1 - ramp);
  if (u < ramp) return (topSpeed * u * u) / (2 * ramp);
  if (u > 1 - ramp) return 1 - (topSpeed * (1 - u) ** 2) / (2 * ramp);
  return topSpeed * (u - ramp / 2);
}

/**
 * When a vehicle reaches full size, as a share of the leg; it shrinks again
 * over the same share at the end. Planes climb, the rest just come into view.
 */
export const swellShare = (mode: TravelMode): number =>
  isAirborne(mode) ? 0.3 : 0.12;

/** Glyph size on screen. Ground vehicles are slimmer drawings than the plane. */
export const glyphPx = (mode: TravelMode): number => (isAirborne(mode) ? 13 : 18);

/** Foam behind a ferry, near water first. Lengths are shares of the leg. */
export const WAKE_LAYERS = [
  { length: 0.09, width: 3.6, opacity: 0.6 },
  { length: 0.18, width: 6.5, opacity: 0.28 },
] as const;

/** Cruise height as a share of the leg's length. */
export const CLIMB = 0.24;

/** The contrail, youngest layer first: older vapour is wider and fainter. */
export const CONTRAIL_LAYERS = [
  { ageSeconds: 0, width: 1.4, opacity: 0.55 },
  { ageSeconds: 0.3, width: 3, opacity: 0.26 },
  { ageSeconds: 0.75, width: 5, opacity: 0.16 },
] as const;

/** The ring that opens where a leg lands. */
export const ARRIVAL_RING_SECONDS = 0.9;
export const ARRIVAL_RING_RADIUS = 22;
/** The stop stays lit as a rim around its airport dot. */
export const ARRIVAL_STOP_RADIUS = 6.5;
