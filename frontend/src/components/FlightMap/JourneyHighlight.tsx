import { memo, useEffect, useMemo, useRef } from 'react';
import { useMapContext, useZoomPanContext } from 'react-simple-maps';
import {
  getZoomAdjustedSize,
  roundedPolylinePath,
  polylineScreenLength,
  stripLeadingMove,
  wavyPolylinePath,
} from './routeUtils';
import {
  modeMedium,
  terrainWaypointsSync,
  type TerrainRequest,
} from '../../lib/terrainRoute';
import { useTerrainRoutes } from '../../hooks/useTerrainRoutes';
import { buildFlightTimeline, buildWake, delayTrail } from './flightTimeline';
import {
  ARRIVAL_RING_RADIUS,
  ARRIVAL_RING_SECONDS,
  ARRIVAL_STOP_RADIUS,
  CLIMB,
  CONTRAIL_LAYERS,
  glyphPx,
  isAirborne,
  WAKE_LAYERS,
} from './flightMotion';
import { useMapColors } from '../../theme/mapColors';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { FlightJourney, TravelMode } from '../../types';

// The glyphs live in lib/planeSprite, shared with the canvas video
// renderers so every surface drives the same vehicles.
import VehicleGlyph from './VehicleGlyph';
import { PLANE_PATH, VEHICLE_INK, HALO_COLOR } from '../../lib/planeSprite';
import { legEndpoints, legMode } from './routeUtils';

interface JourneyHighlightProps {
  journey: FlightJourney;
  /**
   * Seconds per leg.
   *
   * A selected route loops ambiently and can afford to be slow. During replay
   * the plane has to actually arrive before the step advances, or it is cut
   * off mid-ocean every time.
   */
  legDurationSeconds?: number;
  sizeScale?: number;
  /**
   * Loop the flight (ambient selected-route mode) or fly once and park at
   * the destination (replay mode). The replay's settle pause is longer than
   * the flight, and a looping plane visibly took off again right before the
   * step switched.
   */
  loop?: boolean;
  /** Clicking the highlighted route clears it — one of several exits. */
  onClear?: () => void;
}

/**
 * Draws every leg of one journey on top of the aggregate routes, animated in
 * the direction it was actually flown.
 *
 * Direction matters here in a way it does not for the aggregate layer:
 * `aggregateRoutes` merges A→B with B→A under a sorted key, so its
 * departure/arrival do not reflect travel direction. A journey's legs do, and
 * they are drawn in `legOrder`, so an out-and-back reads as two arcs moving
 * opposite ways rather than one ambiguous line.
 *
 * The motion is a flowing dash plus a travelling dot. Both are suppressed
 * under prefers-reduced-motion (see index.css) — a looping animation is a
 * genuine problem for some vestibular conditions, and the highlight still
 * reads without it.
 */
function JourneyHighlight({
  journey,
  legDurationSeconds,
  sizeScale = 1,
  loop = true,
  onClear,
}: JourneyHighlightProps) {
  const repeat = loop ? 'indefinite' : '1';

  /*
    SMIL clocks start at DOCUMENT time zero, not element insertion. A journey
    mounted a minute into the session, playing once with fill=freeze, would
    consider itself long finished and render a frozen plane at the
    destination — which is exactly how the replay broke while the looping
    ambient mode kept working. begin="indefinite" + beginElement() on mount
    pins every animation's t=0 to the moment its journey appears.
  */
  const animatedRef = useRef<SVGGElement | null>(null);

  const legs = [...(journey.legs ?? [])].sort((a, b) => a.legOrder - b.legOrder);

  /*
    Terrain routing (2026-08-18): surface legs bend around what they
    cannot cross. The hook triggers a re-render when the router answers;
    the SMIL clocks restart cleanly because the journeyPath they ride
    changes with it.
  */
  const terrainRequests = useMemo<TerrainRequest[]>(
    () =>
      legs.flatMap((leg) => {
        const medium = modeMedium(legMode(leg));
        const endpoints = legEndpoints(leg);
        if (!medium || !endpoints) return [];
        return [
          {
            from: [
              Number(endpoints.departure.longitude),
              Number(endpoints.departure.latitude),
            ] as [number, number],
            to: [
              Number(endpoints.arrival.longitude),
              Number(endpoints.arrival.latitude),
            ] as [number, number],
            medium,
          },
        ];
      }),
    // legs is derived fresh from the journey each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [journey],
  );
  const terrainVersion = useTerrainRoutes(terrainRequests);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      // One batch, so every clock below shares the same zero.
      animatedRef.current
        ?.querySelectorAll<SVGAnimationElement>(
          'animate, animateMotion, animateTransform',
        )
        .forEach((element) => {
          try {
            element.beginElement();
          } catch {
            /* detached mid-switch; the next mount will begin it */
          }
        });
    });
    return () => cancelAnimationFrame(frame);
    // terrainVersion: when the router reroutes a leg mid-animation the
    // motion path changes shape, so the clocks restart from the origin
    // rather than resuming at a keyPoint of a different path.
  }, [journey.id, terrainVersion]);

  const { map: colors } = useMapColors();
  const { projection } = useMapContext();
  const { k: zoom } = useZoomPanContext();
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  /*
    Slow enough to be ambient rather than agitating, and staggered so a
    multi-leg journey reads as a sequence rather than moving in lockstep.

    Nine seconds, not five: at five the plane crosses an ocean faster than the
    eye follows it, which reads as a loading spinner rather than a flight.
  */
  const legDuration = legDurationSeconds ?? 9;

  /*
    Geometry for every leg, computed before rendering so the whole chain is
    known up front — the single plane needs one continuous path, not one per
    leg.
  */
  const flownPairs = new Map<string, number>();
  const drawn = legs
    .map((leg) => {
      const endpoints = legEndpoints(leg);
      if (!endpoints) return null;
      const { departure: dep, arrival: arr } = endpoints;
      const from = projection([Number(dep.longitude), Number(dep.latitude)]);
      const to = projection([Number(arr.longitude), Number(arr.latitude)]);
      if (!from || !to) return null;
      const mode = legMode(leg);
      const [x1, y1] = from as [number, number];
      const [x2, y2] = to as [number, number];
      // A land leg draws as a straight chord - things on the ground do
      // not bow through the sky - unless the terrain router has found
      // the way around a coastline, in which case it follows that.
      const chord = `M ${x1} ${y1} L ${x2} ${y2}`;
      const chordLen = Math.hypot(x2 - x1, y2 - y1);
      let pathD = chord;
      // Projected path length: the weight that maps time onto keyPoints,
      // so a pause lands exactly on the airport rather than at a km-based
      // guess distorted by the projection.
      let screenLen = chordLen;
      if (isAirborne(mode)) {
        /*
          A flight climbs up the screen away from its track, whichever way it
          is headed. A pair flown again rises a little higher, so an
          out-and-back still reads as two arcs.
        */
        const pair = [dep.id, arr.id].sort((p, q) => p - q).join('-');
        const again = flownPairs.get(pair) ?? 0;
        flownPairs.set(pair, again + 1);
        const climb = Math.min(chordLen * CLIMB, 90) * (1 + (again % 2) * 0.5);
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2 - climb * 2;
        pathD = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
        screenLen = polylineScreenLength(
          Array.from({ length: 17 }, (_, i): [number, number] => {
            const t = i / 16;
            const u = 1 - t;
            return [
              u * u * x1 + 2 * u * t * cx + t * t * x2,
              u * u * y1 + 2 * u * t * cy + t * t * y2,
            ];
          }),
        );
      }
      const medium = modeMedium(mode);
      let chainPoints: [number, number][] = [
        from as [number, number],
        to as [number, number],
      ];
      if (medium) {
        const waypoints = terrainWaypointsSync(
          [Number(dep.longitude), Number(dep.latitude)],
          [Number(arr.longitude), Number(arr.latitude)],
          medium,
        );
        if (waypoints) {
          const projected = waypoints.map((point) => projection(point));
          if (projected.every((p): p is [number, number] => Boolean(p))) {
            pathD = roundedPolylinePath(projected);
            screenLen = polylineScreenLength(projected);
            chainPoints = projected;
          }
        }
      }
      const airborne = isAirborne(mode);
      return {
        leg,
        mode,
        airborne,
        pathD,
        screenLen,
        chainPoints,
        groundD: airborne ? chord : pathD,
        groundLen: airborne ? chordLen : screenLen,
        stop: [x2, y2] as [number, number],
      };
    })
    .filter((entry) => entry !== null);

  /*
    One path for the whole journey.

    Each arc is "M x y Q cx cy x2 y2", and every leg starts exactly where the
    previous one ended, so dropping the M from all but the first splices them
    into a single continuous route. One plane then flies Varna → Vienna →
    Geneva → home in one pass, which is what a trip looks like; a plane per
    leg had three aircraft in the air at once on the same itinerary.
  */
  const journeyPath = drawn
    .map(({ pathD }, index) => (index === 0 ? pathD : stripLeadingMove(pathD)))
    .join(' ');
  const groundPath = drawn
    .map(({ groundD }, index) =>
      index === 0 ? groundD : stripLeadingMove(groundD),
    )
    .join(' ');

  const glyphScale = (mode: TravelMode) =>
    getZoomAdjustedSize(glyphPx(mode) * sizeScale, zoom) / 24;

  /* The journey's timeline lives in flightTimeline.ts, where it is tested. */
  const {
    totalSeconds: journeyDuration,
    motionKeyPoints,
    motionKeyTimes,
    altitudeValues,
    altitudeKeyTimes,
    contrailValues,
    shadowKeyPoints,
    legWindows,
  } = buildFlightTimeline(
    drawn.map(({ leg, screenLen, groundLen, mode }) => ({
      screenLen,
      groundLen,
      mode,
      distanceKm: Number(leg.distanceKm) || 0,
    })),
    {
      legDurationSeconds,
      ambientLegSeconds: legDuration,
      // The loop rests at its destination, so the arrival can be seen.
      holdSeconds: loop ? ARRIVAL_RING_SECONDS + 0.5 : 0,
    },
  );

  /*
    Mixed-mode journeys swap the vehicle at each stop (owner ask,
    2026-08-17: Varna ✈ Geneva 🚆 Basel 🚗 Colmar must SHOW the plane,
    then the train, then the car). One glyph per leg rides the same
    moving group; discrete opacity keyframes hand the baton at each leg's
    takeoff. All-one-mode journeys (nearly all of them) skip the
    machinery and render a single glyph exactly as before.
  */
  const modes = drawn.map(({ mode }) => mode);
  const isMixed = new Set(modes).size > 1;
  const glyphWindows = modes.map((mode, index) => ({
    mode,
    // Visible from this leg's takeoff until the next leg's; the vehicle
    // that just landed keeps the stage through the stop pause.
    from: index === 0 ? 0 : legWindows[index].start,
    until: index === modes.length - 1 ? 1 : legWindows[index + 1].start,
  }));

  const allAirborne = drawn.every(({ airborne }) => airborne);
  // A replayed plane parks the moment it lands; its last ring needs longer.
  const ringSeconds = loop
    ? journeyDuration
    : journeyDuration + ARRIVAL_RING_SECONDS;
  const onRingClock = (fraction: number, plusSeconds = 0) =>
    Math.min(
      (fraction * journeyDuration + plusSeconds) / ringSeconds,
      0.9999,
    ).toFixed(4);

  return (
    <g className="journey-highlight">
      {/* What the flights leave on the ground, under every line. */}
      {drawn.map(
        ({ airborne, groundD }, index) =>
          airborne && (
            <path
              key={`ground-${index}`}
              d={groundD}
              fill="none"
              stroke="#000"
              strokeOpacity={0.16}
              strokeWidth={getZoomAdjustedSize(2 * sizeScale, zoom)}
              strokeLinecap="round"
              pointerEvents="none"
            />
          ),
      )}
      {drawn.map(({ leg, mode, pathD, chainPoints }, index) => {
        const width = getZoomAdjustedSize(2.4 * sizeScale, zoom);
        const dash = getZoomAdjustedSize(7, zoom);
        const gap = getZoomAdjustedSize(9, zoom);
        // The glyph is drawn in a 24-unit box, so this converts it to roughly
        // the diameter the old marker dot had.
        const delay = (index * legDuration) / Math.max(legs.length, 1);
        /*
          Trail signatures (owner ask, 2026-08-18): air solid, land
          dotted, water wavy. The wave lives only in the drawn trail;
          the ship's motion path stays smooth, or its heading would
          wobble the whole crossing.
        */
        const trailD =
          mode === 'ferry'
            ? wavyPolylinePath(
                chainPoints,
                getZoomAdjustedSize(1.7, zoom),
                getZoomAdjustedSize(10, zoom),
              )
            : pathD;

        return (
          <g key={leg.id ?? `${leg.legOrder}-${index}`}>
            {/* Soft outer glow, so the line separates from whatever is under it */}
            <path
              d={trailD}
              fill="none"
              stroke={colors.selectedGlow}
              strokeWidth={width * 2.1}
              strokeLinecap="round"
              strokeOpacity={0.7}
              pointerEvents="none"
            />
            {/* Solid base so the leg is legible with motion disabled.
                Land legs are dotted - the ground-travel signature, same
                language as the aggregate route layer; the ferry's wave
                needs no dash on top. */}
            <path
              d={trailD}
              fill="none"
              stroke={colors.selected}
              strokeWidth={width}
              strokeLinecap="round"
              strokeDasharray={
                mode !== 'flight' && mode !== 'ferry'
                  ? `0.1 ${gap * 0.55}`
                  : undefined
              }
              pointerEvents="none"
            />
            {/* Flowing dashes: offset decreases, so they travel from the path
                start (departure) to its end (arrival). */}
            <path
              className="route-flow"
              d={trailD}
              fill="none"
              stroke="#ffffff"
              strokeWidth={width * (mode !== 'flight' && mode !== 'ferry' ? 0.8 : 0.62)}
              strokeLinecap="round"
              // Flow speaks the mode's language too (owner, 2026-08-19):
              // the airline dash for flights, beads rolling down the
              // track for ground, short chop riding the wave for sea.
              strokeDasharray={
                mode !== 'flight' && mode !== 'ferry'
                  ? `0.1 ${gap * 0.55}`
                  : mode === 'ferry'
                    ? `${dash * 0.5} ${gap * 0.7}`
                    : `${dash} ${gap}`
              }
              strokeOpacity={0.95}
              style={{ animationDelay: `${delay}s` }}
              pointerEvents="none"
            />
            {/* Clicking the highlighted route clears the selection. */}
            <path
              d={pathD}
              fill="none"
              stroke="transparent"
              strokeWidth={getZoomAdjustedSize(16, zoom)}
              strokeLinecap="round"
              style={{ cursor: onClear ? 'pointer' : 'default' }}
              onClick={() => onClear?.()}
            />
          </g>
        );
      })}

      {/*
        One aircraft for the whole trip, flying the legs end to end.

        rotate="auto" turns it along the path tangent, so it banks into each
        arc and always points the way it is travelling. animateMotion sits on
        the group rather than the path: putting it on an element that also
        carries a transform attribute makes the two fight, so the group is
        moved and rotated while the glyph inside is only scaled and centred.

        calcMode="paced" gives constant ground speed across the whole chain,
        including through the corners at each stop.
      */}
      {!prefersReducedMotion && journeyPath && (
        /*
          Keyed by journey, so switching journeys remounts the element and the
          animation restarts from the origin. Without it React reuses the same
          <animateMotion>, which keeps its own clock: the plane carried on
          from wherever it had got to and joined the next route mid-way.
        */
        <g
          key={`${journey.id}-${terrainVersion}`}
          ref={animatedRef}
          pointerEvents="none"
        >
          {/*
            The contrail. The app is named after one; the plane finally
            leaves one. pathLength={1} normalises the whole chain so the
            dashoffset animation can track the plane without measuring the
            path, and the same ease as the motion keeps the trail's tip
            glued to the tail. It dissolves before landing — contrails do.
          */}
          {CONTRAIL_LAYERS.map((layer) => {
            // Spreading vapour is for planes; ground trails keep one line.
            if (!allAirborne && layer.ageSeconds > 0) return null;
            const strength = allAirborne ? layer.opacity : 0.95;
            const drawnOn = delayTrail(
              contrailValues,
              motionKeyTimes,
              layer.ageSeconds / Math.max(journeyDuration, 0.01),
            );
            return (
              <path
                key={layer.ageSeconds}
                d={journeyPath}
                fill="none"
                stroke={colors.routeHighlight}
                strokeWidth={getZoomAdjustedSize(
                  layer.width * (allAirborne ? 1 : 1.7) * sizeScale,
                  zoom,
                )}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1}
                opacity={strength}
              >
                <animate
                  begin="indefinite"
                  attributeName="stroke-dashoffset"
                  values={drawnOn.values}
                  keyTimes={drawnOn.keyTimes}
                  calcMode="linear"
                  dur={`${journeyDuration}s`}
                  repeatCount={repeat}
                  fill="freeze"
                />
                <animate
                  begin="indefinite"
                  attributeName="opacity"
                  values={`${strength};${strength};0`}
                  keyTimes="0;0.72;1"
                  dur={`${journeyDuration}s`}
                  repeatCount={repeat}
                  fill="freeze"
                />
              </path>
            );
          })}
          {/* Foam behind a ferry, gone by the time it docks. */}
          {drawn.map(
            ({ mode, pathD }, index) =>
              mode === 'ferry' &&
              WAKE_LAYERS.map((layer) => {
                const wake = buildWake(legWindows[index], layer.length);
                const clock = {
                  begin: 'indefinite',
                  dur: `${journeyDuration}s`,
                  repeatCount: repeat,
                  fill: 'freeze' as const,
                };
                return (
                  <path
                    key={`wake-${index}-${layer.length}`}
                    d={pathD}
                    fill="none"
                    stroke={colors.routeSea}
                    strokeWidth={getZoomAdjustedSize(layer.width * sizeScale, zoom)}
                    pathLength={1}
                    strokeDasharray={`${layer.length} 3`}
                    strokeDashoffset={layer.length}
                    opacity={0}
                  >
                    <animate
                      {...clock}
                      attributeName="stroke-dashoffset"
                      values={wake.dashOffsets}
                      keyTimes={wake.keyTimes}
                    />
                    <animate
                      {...clock}
                      attributeName="opacity"
                      values={`0;0;${layer.opacity};${layer.opacity};0;0`}
                      keyTimes={wake.fadeTimes}
                    />
                  </path>
                );
              }),
          )}
          {/* Every landing: a ring opens and the stop stays lit in teal. */}
          {drawn.map(({ stop }, index) => {
            const landed = onRingClock(legWindows[index].end);
            const opened = onRingClock(legWindows[index].end, ARRIVAL_RING_SECONDS);
            const size = (px: number) =>
              getZoomAdjustedSize(px * sizeScale, zoom);
            const clock = {
              begin: 'indefinite',
              dur: `${ringSeconds}s`,
              repeatCount: repeat,
              fill: 'freeze' as const,
            };
            return (
              <g key={`stop-${index}`} transform={`translate(${stop[0]} ${stop[1]})`}>
                <circle
                  r={0}
                  fill="none"
                  stroke={colors.routeLand}
                  strokeWidth={size(2.4)}
                  opacity={0}
                >
                  <animate
                    {...clock}
                    attributeName="r"
                    values={`${size(5)};${size(5)};${size(ARRIVAL_RING_RADIUS)};${size(ARRIVAL_RING_RADIUS)}`}
                    keyTimes={`0;${landed};${opened};1`}
                  />
                  <animate
                    {...clock}
                    attributeName="opacity"
                    values="0;0;1;0;0"
                    keyTimes={`0;${landed};${landed};${opened};1`}
                  />
                </circle>
                <circle
                  r={size(ARRIVAL_STOP_RADIUS)}
                  fill={colors.routeLand}
                  stroke={HALO_COLOR}
                  strokeWidth={size(1.4)}
                  opacity={0}
                >
                  <animate
                    {...clock}
                    attributeName="opacity"
                    calcMode="discrete"
                    values="0;1;1"
                    keyTimes={`0;${landed};1`}
                  />
                </circle>
              </g>
            );
          })}
          {/* The shadow runs along the ground while the plane climbs. */}
          {drawn.some(({ airborne }) => airborne) && (
            <g opacity={drawn[0].airborne ? 0.22 : 0}>
              {isMixed && (
                <animate
                  begin="indefinite"
                  attributeName="opacity"
                  calcMode="discrete"
                  values={[
                    ...glyphWindows.map(({ mode }) =>
                      isAirborne(mode) ? '0.22' : '0',
                    ),
                    isAirborne(modes[modes.length - 1]) ? '0.22' : '0',
                  ].join(';')}
                  keyTimes={[...glyphWindows.map(({ from }) => from), 1].join(';')}
                  dur={`${journeyDuration}s`}
                  repeatCount={repeat}
                  fill="freeze"
                />
              )}
              <animateMotion
                begin="indefinite"
                dur={`${journeyDuration}s`}
                repeatCount={repeat}
                fill="freeze"
                path={groundPath}
                rotate="auto"
                calcMode="linear"
                keyPoints={shadowKeyPoints}
                keyTimes={motionKeyTimes}
              />
              <path
                d={PLANE_PATH}
                fill="#000"
                transform={`scale(${glyphScale('flight') * 1.35}) translate(-12 -12)`}
              />
            </g>
          )}
          <g>
          {/*
            linear over the timeline: fly, hold at the airport (same keyPoint
            twice), fly on. Per-leg speed comes from the timeline itself.
          */}
          <animateMotion
            begin="indefinite"
            dur={`${journeyDuration}s`}
            repeatCount={repeat}
            fill="freeze"
            path={journeyPath}
            rotate="auto"
            calcMode="linear"
            keyPoints={motionKeyPoints}
            keyTimes={motionKeyTimes}
          />
          {/*
            Altitude illusion: the glyph grows to cruise size mid-leg and
            shrinks for every landing — one climb-and-descent per leg, built
            from the leg count so a three-leg trip dips at each stop.
          */}
          <g>
            <animateTransform
              begin="indefinite"
              attributeName="transform"
              type="scale"
              values={altitudeValues}
              keyTimes={altitudeKeyTimes}
              calcMode="linear"
              dur={`${journeyDuration}s`}
              repeatCount={repeat}
            fill="freeze"
            />
            {/*
              routeHighlight inverts with the theme — near-black on the light
              map, pale on the dark one — so the aircraft reads against the
              route beneath it either way. The halo is the ocean colour, which
              separates it from the line rather than blending into it as white
              did on cream.
            */}
            {!isMixed ? (
              <VehicleGlyph
                mode={modes[0] ?? 'flight'}
                transform={`scale(${glyphScale(modes[0])}) translate(-12 -12)`}
                fill={VEHICLE_INK}
                outline={HALO_COLOR}
              />
            ) : (
              /*
                The baton pass: every leg's vehicle rides the same moving
                group; discrete opacity keyframes show exactly one at a
                time, swapping at each next leg's departure. The vehicle
                that just arrived keeps the stop pause - you watch the
                plane land in Geneva, then the train pulls out.
              */
              glyphWindows.map((window, index) => (
                <g key={index} opacity={index === 0 ? 1 : 0}>
                  {/* keyTimes must span 0..1 exactly or SMIL drops the
                      whole animation, hence the fixed four-point form. */}
                  <animate
                    begin="indefinite"
                    attributeName="opacity"
                    values={
                      index === 0
                        ? '1;0;0'
                        : window.until >= 1
                          ? '0;1;1'
                          : '0;1;0;0'
                    }
                    keyTimes={
                      index === 0
                        ? `0;${window.until};1`
                        : window.until >= 1
                          ? `0;${window.from};1`
                          : `0;${window.from};${window.until};1`
                    }
                    calcMode="discrete"
                    dur={`${journeyDuration}s`}
                    repeatCount={repeat}
                    fill="freeze"
                  />
                  <VehicleGlyph
                    mode={window.mode}
                    transform={`scale(${glyphScale(window.mode)}) translate(-12 -12)`}
                    fill={VEHICLE_INK}
                    outline={HALO_COLOR}
                  />
                </g>
              ))
            )}
          </g>
          </g>
        </g>
      )}
    </g>
  );
}

export default memo(JourneyHighlight);
