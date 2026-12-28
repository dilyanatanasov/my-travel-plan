import type { TravelMode } from '../../types';

/**
 * How a flight moves, shared by the flat map and the globe: it gathers speed,
 * climbs away from its own shadow, and slows down to land. Leg durations are
 * untouched, so the replay clock and its audio stay in step. Anything on the
 * ground keeps one speed and casts no shadow.
 */

export const isAirborne = (mode: TravelMode): boolean => mode === 'flight';

/** Fraction of the way flown at a fraction of the leg's time. */
export function flightEase(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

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
