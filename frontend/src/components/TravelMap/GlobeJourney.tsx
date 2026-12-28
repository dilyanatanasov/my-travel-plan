import { memo } from 'react';
import { useMapContext } from 'react-simple-maps';
import VehicleGlyph from '../FlightMap/VehicleGlyph';
import {
  ARRIVAL_RING_RADIUS,
  ARRIVAL_RING_SECONDS,
  ARRIVAL_STOP_RADIUS,
  CONTRAIL_LAYERS,
  isAirborne,
} from '../FlightMap/flightMotion';
import { PLANE_PATH, VEHICLE_INK, HALO_COLOR } from '../../lib/planeSprite';
import { useMapColors } from '../../theme/mapColors';
import {
  cameraCenter,
  heightAt,
  placeOnGlobe,
  type GlobeStage,
  type JourneyTimeline,
  type PlaneFrame,
  type TimelineSegment,
} from './globeUtils';

interface GlobeJourneyProps {
  timeline: JourneyTimeline;
  /** Sampled each frame by GlobeView's loops; null draws the route alone. */
  plane: PlaneFrame | null;
  sizeScale?: number;
}

const STEPS = 40;

/** A stretch of a leg as an SVG path, broken where the planet hides it. */
function legPath(
  stage: GlobeStage,
  segment: TimelineSegment,
  from: number,
  to: number,
  raised: boolean,
): string {
  let d = '';
  let drawing = false;
  const steps = Math.max(2, Math.ceil(STEPS * (to - from)));
  for (let i = 0; i <= steps; i++) {
    const f = from + ((to - from) * i) / steps;
    const point = placeOnGlobe(
      stage,
      segment.interpolate(f),
      raised ? heightAt(segment, f) : 0,
    );
    if (point.seen) {
      d += `${drawing ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    }
    drawing = point.seen;
  }
  return d;
}

/**
 * One journey as seen from space: arcs that leave the ground, their shadow on
 * it, a contrail that spreads as it ages, and the vehicle itself.
 *
 * Not the flat map's JourneyHighlight: that one is SMIL along a path computed
 * once, and here the projection changes every frame. The camera loop already
 * knows where the plane is, so it is simply drawn there and the two cannot
 * drift apart. The motion itself (flightMotion, per-leg seconds, ground
 * stops) is shared.
 */
function GlobeJourney({ timeline, plane, sizeScale = 1 }: GlobeJourneyProps) {
  const { map: colors } = useMapColors();
  const { projection } = useMapContext();
  const rotate = projection.rotate ? projection.rotate() : [0, 0, 0];
  const translate = projection.translate?.() ?? [0, 0];
  const stage: GlobeStage = {
    x: translate[0],
    y: translate[1],
    radius: projection.scale?.() ?? 1,
    center: cameraCenter([rotate[0], rotate[1]]),
  };
  const width = 2.4 * sizeScale;

  let vehicle = null;
  if (plane) {
    const segment = timeline.segments[plane.legIndex];
    const at = (f: number, raised: boolean) =>
      placeOnGlobe(
        stage,
        segment.interpolate(f),
        raised ? heightAt(segment, f) : 0,
      );
    const bearing = (raised: boolean) => {
      const a = at(Math.max(0, plane.flown - 0.01), raised);
      const b = at(Math.min(1, plane.flown + 0.01), raised);
      return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    };
    const position = at(plane.flown, true);
    const shadow = at(plane.flown, false);
    // A 24-unit glyph at ~13px, swelling to cruise size.
    const scale = ((13 * sizeScale) / 24) * plane.altitude;
    vehicle = position.seen && (
      <>
        {segment.peak > 0 && shadow.seen && (
          <path
            d={PLANE_PATH}
            transform={`translate(${shadow.x} ${shadow.y}) rotate(${bearing(false)}) scale(${scale * 0.8}) translate(-12 -12)`}
            fill="#000"
            opacity={0.24}
          />
        )}
        <g
          transform={`translate(${position.x} ${position.y}) rotate(${bearing(true)})`}
        >
          <VehicleGlyph
            mode={plane.mode}
            transform={`scale(${scale}) translate(-12 -12)`}
            fill={VEHICLE_INK}
            outline={HALO_COLOR}
          />
        </g>
      </>
    );
  }

  return (
    <g className="journey-highlight" pointerEvents="none">
      {timeline.segments.map((segment, index) => {
        const raised = segment.peak > 0;
        const track = legPath(stage, segment, 0, 1, raised);
        const flown = !plane
          ? 0
          : index < plane.legIndex
            ? 1
            : index === plane.legIndex
              ? plane.flown
              : 0;
        // Land is dotted, as on the flat map. The ferry keeps a solid line:
        // its terrain route already reads as a sea lane.
        const dotted = !isAirborne(segment.mode) && segment.mode !== 'ferry';
        const flownSeconds = segment.endS - segment.startS;
        return (
          <g key={index} fill="none" strokeLinecap="round">
            {raised && (
              <path
                d={legPath(stage, segment, 0, 1, false)}
                stroke="#000"
                strokeWidth={width * 0.8}
                strokeOpacity={0.16}
              />
            )}
            <path
              d={track}
              stroke={colors.selectedGlow}
              strokeWidth={width * 2.6}
              strokeOpacity={0.28}
            />
            <path
              d={track}
              stroke={colors.selected}
              strokeWidth={width}
              strokeDasharray={dotted ? `0.1 ${4.5 * sizeScale}` : undefined}
            />
            {flown > 0 &&
              CONTRAIL_LAYERS.map((layer) => {
                // Spreading vapour is for planes; the ground keeps one line.
                if (!raised && layer.ageSeconds > 0) return null;
                const tip = flown - layer.ageSeconds / flownSeconds;
                const settled = index < (plane?.legIndex ?? 0) ? 1 : tip;
                if (settled <= 0.01) return null;
                return (
                  <path
                    key={layer.ageSeconds}
                    d={legPath(stage, segment, 0, settled, raised)}
                    stroke={colors.routeHighlight}
                    strokeWidth={layer.width * sizeScale}
                    strokeOpacity={layer.opacity}
                  />
                );
              })}
          </g>
        );
      })}

      {/* Where it has landed: a teal stop, opened by a ring. */}
      {plane?.sinceLanding.map((since, index) => {
        if (since < 0) return null;
        const stop = placeOnGlobe(stage, timeline.segments[index].to);
        if (!stop.seen) return null;
        const u = since / ARRIVAL_RING_SECONDS;
        return (
          <g key={index}>
            {u < 1 && (
              <circle
                cx={stop.x}
                cy={stop.y}
                r={(5 + (ARRIVAL_RING_RADIUS - 5) * u) * sizeScale}
                fill="none"
                stroke={colors.routeLand}
                strokeWidth={2.4 * sizeScale}
                opacity={1 - u}
              />
            )}
            <circle
              cx={stop.x}
              cy={stop.y}
              r={ARRIVAL_STOP_RADIUS * sizeScale}
              fill={colors.routeLand}
              stroke={HALO_COLOR}
              strokeWidth={1.4 * sizeScale}
            />
          </g>
        );
      })}

      {vehicle}
    </g>
  );
}

export default memo(GlobeJourney);
