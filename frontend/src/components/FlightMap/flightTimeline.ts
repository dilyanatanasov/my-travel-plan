import { legFlightSeconds, STOP_PAUSE_SECONDS } from '../TravelMap/useJourneyReplay';
import { swellShare, travelEase } from './flightMotion';
import type { TravelMode } from '../../types';

/**
 * The SMIL timeline for one journey's plane: fly a leg (time from its own
 * distance), land, pause on the ground, fly the next.
 *
 * Built as parallel keyPoints (position as a fraction of on-screen path
 * length) and keyTimes (fractions of total time), with a pause encoded as the
 * same keyPoint twice. The altitude profile rides the same clock: climb to a
 * held 1.9× cruise inside each leg's slice, ground size through every stop.
 *
 * Replay mode (legDurationSeconds provided) times legs by real distance; the
 * ambient selected-route loop keeps its flat per-leg pace (it is scenery,
 * not narration).
 *
 * Pure on purpose — extracted from JourneyHighlight (2026-08-13) so the list
 * invariants SMIL cares about (monotonic keyTimes, lists ending exactly at
 * "1", pause duplicates) are testable without an SVG renderer.
 */

export interface TimelineLeg {
  /** Projected chord length on screen — the weight mapping time to position. */
  screenLen: number;
  /** Great-circle distance, used for per-leg speed in replay mode. */
  distanceKm: number;
  /** Length of the track on the ground, for the shadow; screenLen if absent. */
  groundLen?: number;
  /** How it sets off and arrives; without one it keeps a single speed. */
  mode?: TravelMode;
}

export interface FlightTimeline {
  totalSeconds: number;
  motionKeyPoints: string;
  motionKeyTimes: string;
  altitudeValues: string;
  altitudeKeyTimes: string;
  /** The shadow's position on the ground track, on motionKeyTimes. */
  shadowKeyPoints: string;
  /**
   * Each leg's travel window as fractions of totalSeconds (pauses
   * excluded) - what the mixed-mode glyph swap keys its visibility on.
   */
  legWindows: { start: number; end: number }[];
}

const CRUISE_SCALE = '1.9';
/** Straight steps per eased leg: enough that the joins cannot be seen. */
const EASE_STEPS = 12;
/** Ground vehicles change speed in a shorter stretch, so they need more. */
const GROUND_EASE_STEPS = 24;

const stepsFor = (mode: TravelMode) =>
  mode === 'flight' ? EASE_STEPS : GROUND_EASE_STEPS;

export function buildFlightTimeline(
  legs: TimelineLeg[],
  options: {
    legDurationSeconds?: number;
    ambientLegSeconds?: number;
    /** Time parked at the end before an ambient loop starts over. */
    holdSeconds?: number;
  } = {},
): FlightTimeline {
  const { legDurationSeconds, ambientLegSeconds = 9, holdSeconds = 0 } = options;

  const legSeconds = legs.map(({ distanceKm }) =>
    legDurationSeconds !== undefined
      ? legFlightSeconds(distanceKm)
      : ambientLegSeconds,
  );
  const totalSeconds =
    legSeconds.reduce((a, b) => a + b, 0) +
    STOP_PAUSE_SECONDS * Math.max(legs.length - 1, 0) +
    holdSeconds;
  const totalScreenLen = legs.reduce((a, d) => a + d.screenLen, 0) || 1;
  const groundOf = (d: TimelineLeg) => d.groundLen ?? d.screenLen;
  const totalGroundLen = legs.reduce((a, d) => a + groundOf(d), 0) || 1;

  const keyPoints: string[] = ['0'];
  const shadowPoints: string[] = ['0'];
  const keyTimes: string[] = ['0'];
  const altitudeValuesArr: string[] = ['1'];
  const altitudeKeyTimesArr: string[] = ['0'];
  const legWindows: { start: number; end: number }[] = [];
  let t = 0;
  let len = 0;
  let ground = 0;
  const mark = (atSeconds: number, flown: number, covered: number) => {
    keyPoints.push((flown / totalScreenLen).toFixed(4));
    shadowPoints.push((covered / totalGroundLen).toFixed(4));
    keyTimes.push((atSeconds / totalSeconds).toFixed(4));
  };
  legs.forEach((d, i) => {
    const legT = legSeconds[i];
    legWindows.push({
      start: Number((t / totalSeconds).toFixed(4)),
      end: Number(((t + legT) / totalSeconds).toFixed(4)),
    });
    /*
      Land legs swell to the same cruise size as the plane. Realism said
      "a train does not climb" and held them at 1 - and the owner could
      not see the train at all (2026-08-18). The mid-leg swell is a
      VISIBILITY device, not an altitude claim; every vehicle deserves it.
    */
    const swell = swellShare(d.mode ?? 'flight');
    altitudeValuesArr.push(CRUISE_SCALE, CRUISE_SCALE, '1');
    altitudeKeyTimesArr.push(
      ((t + swell * legT) / totalSeconds).toFixed(4),
      ((t + (1 - swell) * legT) / totalSeconds).toFixed(4),
      ((t + legT) / totalSeconds).toFixed(4),
    );
    if (d.mode) {
      const steps = stepsFor(d.mode);
      for (let k = 1; k < steps; k++) {
        const eased = travelEase(d.mode, k / steps);
        mark(
          t + (k / steps) * legT,
          len + eased * d.screenLen,
          ground + eased * groundOf(d),
        );
      }
    }
    t += legT;
    len += d.screenLen;
    ground += groundOf(d);
    mark(t, len, ground);
    if (i < legs.length - 1) {
      t += STOP_PAUSE_SECONDS;
      mark(t, len, ground);
      altitudeValuesArr.push('1');
      altitudeKeyTimesArr.push((t / totalSeconds).toFixed(4));
    }
  });
  if (holdSeconds > 0 && legs.length > 0) {
    mark(totalSeconds, len, ground);
    altitudeValuesArr.push('1');
    altitudeKeyTimesArr.push('1');
  }
  // Guard against rounding: SMIL wants the lists to end exactly at 1.
  keyPoints[keyPoints.length - 1] = '1';
  shadowPoints[shadowPoints.length - 1] = '1';
  keyTimes[keyTimes.length - 1] = '1';
  altitudeKeyTimesArr[altitudeKeyTimesArr.length - 1] = '1';

  return {
    totalSeconds,
    motionKeyPoints: keyPoints.join(';'),
    motionKeyTimes: keyTimes.join(';'),
    altitudeValues: altitudeValuesArr.join(';'),
    altitudeKeyTimes: altitudeKeyTimesArr.join(';'),
    shadowKeyPoints: shadowPoints.join(';'),
    legWindows,
  };
}

/**
 * One leg's trail: a dash on a path with pathLength 1, uncovered as the
 * vehicle passes and left lit once it has landed. `ageSeconds` runs it that
 * far behind; stacked under the fresh trail with a wider stroke, that is what
 * makes a contrail spread with age.
 */
export function buildTrail(
  mode: TravelMode,
  leg: { start: number; end: number },
  ageSeconds: number,
  totalSeconds: number,
): { dashOffsets: string; keyTimes: string } {
  const age = ageSeconds / Math.max(totalSeconds, 0.01);
  const span = leg.end - leg.start;
  const steps = stepsFor(mode);
  const points: [number, number][] = [[0, 0]];
  for (let k = 0; k <= steps; k++) {
    points.push([leg.start + age + (k / steps) * span, travelEase(mode, k / steps)]);
  }
  // SMIL needs the list to end exactly at 1, even mid-trail.
  const kept = points.filter(([time]) => time < 1);
  const next = points[kept.length];
  const [lastTime, lastFlown] = kept[kept.length - 1];
  const flownAtEnd = next
    ? lastFlown + ((next[1] - lastFlown) * (1 - lastTime)) / Math.max(next[0] - lastTime, 1e-6)
    : lastFlown;
  kept.push([1, flownAtEnd]);
  return {
    dashOffsets: kept.map(([, flown]) => (1 - flown).toFixed(4)).join(';'),
    keyTimes: kept.map(([time]) => (time === 0 || time === 1 ? String(time) : time.toFixed(4))).join(';'),
  };
}

/**
 * A stretch of foam that follows a ferry: a dash of `length` on a path with
 * pathLength 1, for the slice of the journey's clock that the leg takes.
 */
export function buildWake(
  leg: { start: number; end: number },
  length: number,
): { dashOffsets: string; keyTimes: string; fadeTimes: string } {
  const span = leg.end - leg.start;
  const offsets = [length.toFixed(4)];
  const times = ['0'];
  for (let k = 0; k <= GROUND_EASE_STEPS; k++) {
    const u = k / GROUND_EASE_STEPS;
    offsets.push((length - travelEase('ferry', u)).toFixed(4));
    times.push(Math.min(leg.start + u * span, 1).toFixed(4));
  }
  offsets.push((length - 1).toFixed(4));
  times.push('1');
  return {
    dashOffsets: offsets.join(';'),
    keyTimes: times.join(';'),
    // Hidden, building up, full, gone as it docks, hidden.
    fadeTimes: [0, leg.start, leg.start + span * 0.15, leg.end - span * 0.2, leg.end, 1]
      .map((time) => Math.min(time, 1).toFixed(4))
      .join(';'),
  };
}
