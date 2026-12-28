import { memo, useEffect, useMemo, useRef } from 'react';
import { geoInterpolate } from 'd3-geo';
import { useMapContext } from 'react-simple-maps';
import PlaneGlyph from '../FlightMap/PlaneGlyph';
import { flightEase } from '../FlightMap/flightMotion';
import type { AggregatedRoute } from '../FlightMap/routeUtils';
import { PLANE_PATH } from '../../lib/planeSprite';
import { flightPeak, RESTING_LIFT, placeOnGlobe, stageOf } from './globeUtils';

/** A few in the air is a living map; one per route is a swarm. */
const MAX_PLANES = 4;
const CROSSING_SECONDS = 9;
/** The rest of each round is spent on the ground, out of sight. */
const ROUND_SECONDS = 12;

const lonLat = (place: { longitude: unknown; latitude: unknown }) =>
  [Number(place.longitude), Number(place.latitude)] as [number, number];

/**
 * Planes on the longest routes while nothing else is happening. Moved by hand
 * rather than through state: the globe itself is not redrawn for them.
 */
function GlobeIdlePlanes({
  routes,
  sizeScale,
}: {
  routes: AggregatedRoute[];
  sizeScale: number;
}) {
  const { projection } = useMapContext();
  const stageRef = useRef(stageOf(projection));
  stageRef.current = stageOf(projection);
  const planes = useRef<(SVGGElement | null)[]>([]);
  const shadows = useRef<(SVGGElement | null)[]>([]);

  const tracks = useMemo(
    () =>
      routes
        .filter((route) => (route.mode ?? 'flight') === 'flight')
        .map((route) => {
          const from = lonLat(route.departure);
          const to = lonLat(route.arrival);
          return { key: route.key, at: geoInterpolate(from, to), peak: flightPeak(from, to) * RESTING_LIFT };
        })
        .sort((a, b) => b.peak - a.peak)
        .slice(0, MAX_PLANES),
    [routes],
  );

  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      const stage = stageRef.current;
      tracks.forEach(({ at, peak }, i) => {
        const plane = planes.current[i];
        const shadow = shadows.current[i];
        if (!plane || !shadow) return;
        const round = now / 1000 / ROUND_SECONDS + i * 0.37;
        const t = ((round % 1) * ROUND_SECONDS) / CROSSING_SECONDS;
        const f = flightEase(t);
        const spot = (k: number, raised: boolean) =>
          placeOnGlobe(stage, at(k), raised ? peak * Math.sin(Math.PI * k) : 0);
        const put = (node: SVGElement, raised: boolean, scale: number) => {
          const here = spot(f, raised);
          const shown = t < 1 && here.seen;
          node.style.display = shown ? '' : 'none';
          if (!shown) return;
          const a = spot(Math.max(0, f - 0.01), raised);
          const b = spot(Math.min(1, f + 0.01), raised);
          const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          node.setAttribute(
            'transform',
            `translate(${here.x} ${here.y}) rotate(${angle}) scale(${scale})`,
          );
        };
        const size = sizeScale * (0.6 + 0.35 * Math.sin(Math.PI * Math.min(f, 1)));
        put(plane, true, size);
        put(shadow, false, size * 0.8);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tracks, sizeScale]);

  return (
    <g pointerEvents="none" aria-hidden="true">
      {tracks.map((track, i) => (
        <g key={track.key}>
          <g style={{ display: 'none' }} ref={(node) => (shadows.current[i] = node)}>
            <path d={PLANE_PATH} transform="translate(-12 -12)" fill="#000" opacity={0.24} />
          </g>
          <g style={{ display: 'none' }} ref={(node) => (planes.current[i] = node)}>
            <PlaneGlyph transform="translate(-12 -12)" fill="#fff" outline="#0f3d3e" />
          </g>
        </g>
      ))}
    </g>
  );
}

export default memo(GlobeIdlePlanes);
