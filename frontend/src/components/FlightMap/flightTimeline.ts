import { legFlightSeconds, STOP_PAUSE_SECONDS } from '../TravelMap/useJourneyReplay';
import { flightEase } from './flightMotion';

/**
 * The SMIL timeline for one journey's plane: fly a leg (time from its own
 * distance), land, pause on the ground, fly the next.
 *
 * Built as parallel keyPoints (position as a fraction of on-screen path
 * length) and keyTimes (fractions of total time), with a pause encoded as the
 * same keyPoint twice. The altitude profile rides the same clock: climb to a
 * held 1.9× cruise inside each leg's slice, ground size through every stop.
 * The contrail's tip tracks the plane: dashoffset is 1 - lengthFraction.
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
  /** Eases into take-off and landing. Ground vehicles keep one speed. */
  airborne?: boolean;
}

export interface FlightTimeline {
  totalSeconds: number;
  motionKeyPoints: string;
  motionKeyTimes: string;
  altitudeValues: string;
  altitudeKeyTimes: string;
  contrailValues: string;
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
    altitudeValuesArr.push(CRUISE_SCALE, CRUISE_SCALE, '1');
    altitudeKeyTimesArr.push(
      ((t + 0.3 * legT) / totalSeconds).toFixed(4),
      ((t + 0.7 * legT) / totalSeconds).toFixed(4),
      ((t + legT) / totalSeconds).toFixed(4),
    );
    if (d.airborne) {
      for (let k = 1; k < EASE_STEPS; k++) {
        const eased = flightEase(k / EASE_STEPS);
        mark(
          t + (k / EASE_STEPS) * legT,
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
    contrailValues: keyPoints.map((p) => (1 - Number(p)).toFixed(4)).join(';'),
    shadowKeyPoints: shadowPoints.join(';'),
    legWindows,
  };
}

/**
 * The same draw-on animation, some seconds behind. Stacked under the fresh
 * trail with a wider stroke, it is what makes the contrail spread with age.
 */
export function delayTrail(
  values: string,
  keyTimes: string,
  delay: number,
): { values: string; keyTimes: string } {
  if (delay <= 0) return { values, keyTimes };
  const v = values.split(';').map(Number);
  const times = keyTimes.split(';').map((time) => Number(time) + delay);
  const outValues = [v[0]];
  const outTimes = [0];
  for (let i = 0; i < v.length; i++) {
    if (times[i] >= 1) {
      // Cut the list exactly at the end of the clock, where SMIL needs it.
      const before = times[i - 1] ?? 0;
      const share = (1 - before) / Math.max(times[i] - before, 1e-6);
      const previous = v[i - 1] ?? v[0];
      outValues.push(previous + (v[i] - previous) * share);
      outTimes.push(1);
      break;
    }
    outValues.push(v[i]);
    outTimes.push(times[i]);
  }
  return {
    values: outValues.map((n) => n.toFixed(4)).join(';'),
    keyTimes: outTimes.map((n) => (Number.isInteger(n) ? String(n) : n.toFixed(4))).join(';'),
  };
}
