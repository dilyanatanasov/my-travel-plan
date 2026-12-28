import { memo, useMemo } from 'react';
import { useMapContext, useZoomPanContext } from 'react-simple-maps';
import type { Airport } from '../../types';
import { getZoomAdjustedSize } from '../../components/FlightMap/routeUtils';
import { useMapColors } from '../../theme/mapColors';
import { MAJOR_AIRPORTS } from './majorAirports';
import { placeName } from './places';

/** How close a tap must land, in screen pixels. Half a 56 px target. */
const TAP_REACH = 28;
/** Offered dots keep this far from a better one, so a tap can tell them apart. */
const MIN_GAP = 22;

interface Spot {
  code: string;
  name: string;
  x: number;
  y: number;
  /** The full record, for places already on the map. */
  airport: Airport | null;
  /** 0 on the route, 1 been there, 2 offered. */
  rank: 0 | 1 | 2;
}

interface TripEntryLayerProps {
  /** Airports already on the map. */
  ownAirports: Airport[];
  stops: Airport[];
  sizeScale?: number;
  onPick: (spot: { code: string; airport: Airport | null }) => void;
  /** A tap that found no airport; `onLand` when there was a country there. */
  onMiss: (onLand: boolean) => void;
  wasDragRef: React.RefObject<boolean>;
}

/**
 * The places to tap while a flight is being added, and what catches the taps.
 *
 * The catcher covers the whole map, so nothing beneath it - least of all a
 * country - can be changed by a tap meant for a city. Dragging and pinching
 * pass through to the map as usual.
 */
function TripEntryLayer({
  ownAirports,
  stops,
  sizeScale = 1,
  onPick,
  onMiss,
  wasDragRef,
}: TripEntryLayerProps) {
  const { map: colors } = useMapColors();
  const { projection, width, height } = useMapContext();
  const { k: zoom } = useZoomPanContext();
  const px = (size: number) => getZoomAdjustedSize(size, zoom);

  const spots = useMemo(() => {
    const found = new Map<string, Spot>();
    const add = (
      code: string,
      name: string,
      lon: number,
      lat: number,
      rank: Spot['rank'],
      airport: Airport | null,
    ) => {
      if (found.has(code)) return;
      const at = projection([lon, lat]);
      if (at) found.set(code, { code, name, x: at[0], y: at[1], rank, airport });
    };
    const addAirport = (airport: Airport, rank: Spot['rank']) =>
      add(
        airport.iataCode,
        placeName(airport),
        Number(airport.longitude),
        Number(airport.latitude),
        rank,
        airport,
      );
    stops.forEach((stop) => addAirport(stop, 0));
    // Cities pose as airports with negative ids; a flight needs a real one.
    ownAirports.filter((a) => a.id > 0).forEach((a) => addAirport(a, 1));
    MAJOR_AIRPORTS.forEach(([code, name, lon, lat]) =>
      add(code, name, lon, lat, 2, null),
    );
    return [...found.values()];
  }, [projection, stops, ownAirports]);

  /* The likeliest places win the room: a dot that would touch a better one
     waits for more zoom, and so does a name that would run over another. */
  const shown = useMemo(() => {
    type Box = [left: number, top: number, right: number, bottom: number];
    const overlaps = (a: Box, b: Box) =>
      a[0] < b[2] + 3 && a[2] > b[0] - 3 && a[1] < b[3] && a[3] > b[1];
    const dotBox = (s: Spot): Box => [
      s.x * zoom - 5,
      s.y * zoom - 5,
      s.x * zoom + 5,
      s.y * zoom + 5,
    ];
    const kept: Array<Spot & { size: number; hasName: boolean }> = [];
    const names: Box[] = [];
    for (const rank of [0, 1, 2] as const) {
      for (const spot of spots) {
        if (spot.rank !== rank) continue;
        const isClear =
          rank < 2 ||
          (names.every((name) => !overlaps(name, dotBox(spot))) &&
            kept.every(
              (other) =>
                Math.hypot(other.x - spot.x, other.y - spot.y) * zoom >= MIN_GAP,
            ));
        if (!isClear) continue;
        kept.push({ ...spot, size: rank === 0 ? 14 : 12, hasName: false });
      }
      for (const spot of kept) {
        if (spot.rank !== rank) continue;
        const left = spot.x * zoom + 9;
        const top = spot.y * zoom - spot.size / 2 - 1;
        const box: Box = [
          left,
          top,
          left + spot.name.length * spot.size * 0.56,
          top + spot.size + 2,
        ];
        spot.hasName =
          rank === 0 ||
          (names.every((name) => !overlaps(name, box)) &&
            kept.every(
              // Two airports of one city can share the name.
              (o) => o.name === spot.name || !overlaps(dotBox(o), box),
            ));
        if (spot.hasName) names.push(box);
      }
    }
    return kept;
  }, [spots, zoom]);

  const handleTap = (event: React.MouseEvent<SVGRectElement>) => {
    if (wasDragRef.current) return;
    const toMap = event.currentTarget.getScreenCTM()?.inverse();
    if (!toMap) return;
    const tap = new DOMPoint(event.clientX, event.clientY).matrixTransform(toMap);
    let best: Spot | null = null;
    let bestAt = TAP_REACH;
    for (const spot of shown) {
      const away = Math.hypot(spot.x - tap.x, spot.y - tap.y) * zoom;
      if (away < bestAt) {
        best = spot;
        bestAt = away;
      }
    }
    if (best) onPick(best);
    else {
      onMiss(
        document
          .elementsFromPoint(event.clientX, event.clientY)
          .some((element) => element.hasAttribute('data-country-iso')),
      );
    }
  };

  return (
    <g className="trip-entry-layer">
      <g pointerEvents="none">
        {/* Names last, so no dot is painted over one. */}
        {shown.map((spot) => (
          <circle
            key={spot.code}
            cx={spot.x}
            cy={spot.y}
            r={px((spot.rank === 0 ? 5.5 : 3.8) * Math.max(sizeScale, 0.9))}
            fill={spot.rank === 0 ? colors.label : colors.airportFill}
            stroke={colors.ocean}
            strokeWidth={px(1.6)}
          />
        ))}
        {shown.map(
          (spot) =>
            spot.hasName && (
              <text
                key={spot.code}
                x={spot.x + px(9)}
                y={spot.y}
                dominantBaseline="central"
                fontSize={px(spot.size)}
                fontWeight={spot.rank === 0 ? 700 : 600}
                fill={colors.label}
                stroke={colors.ocean}
                strokeWidth={px(3.2)}
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {spot.name}
              </text>
            ),
        )}
      </g>
      <rect
        x={-width * 2}
        y={-height * 2}
        width={width * 5}
        height={height * 5}
        fill="transparent"
        style={{ cursor: 'crosshair' }}
        onClick={handleTap}
      />
    </g>
  );
}

export default memo(TripEntryLayer);
