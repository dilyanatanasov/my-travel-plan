import { memo, useState } from 'react';
import { useMapColors } from '../../theme/mapColors';

/* Collapsed state is remembered: a map key is teaching material - once
   someone knows the colors they may not want the box again (owner,
   2026-08-19: "assess when they are needed"). */
const COLLAPSE_KEY = 'contrail:legend-collapsed';

interface MapLegendProps {
  showFlights: boolean;
  stats: {
    visitedCount: number;
    transitCount: number;
    flightRoutes: number;
    airports: number;
  };
}

/** What the colours and lines on the map mean. */
export function MapLegendList({ showFlights }: { showFlights: boolean }) {
  const { map: colors, legend } = useMapColors();
  return (
    <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {legend.map((entry) => (
        <li key={entry.label} className="flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded flex-shrink-0 ring-1 ring-ink/25"
            style={{ backgroundColor: entry.color }}
            aria-hidden="true"
          />
          <span className="map-glass-muted">{entry.label}</span>
        </li>
      ))}

      {showFlights && (
        <>
          {/* Pale air and sea with a dark edge, dotted teal ground. */}
          <li className="flex items-center gap-1.5">
            <span
              className="w-5 h-0.5 rounded flex-shrink-0"
              style={{
                backgroundColor: colors.route,
                boxShadow: colors.routeCasing && `0 0 0 1.5px ${colors.routeCasing}`,
              }}
              aria-hidden="true"
            />
            <span className="map-glass-muted">Air</span>
          </li>
          <li className="flex items-center gap-1.5">
            <span
              className="w-5 h-0.5 flex-shrink-0"
              style={{
                backgroundImage: `radial-gradient(circle, ${colors.routeLand} 42%, transparent 46%)`,
                backgroundSize: '5px 2px',
              }}
              aria-hidden="true"
            />
            <span className="map-glass-muted">Land</span>
          </li>
          <li className="flex items-center gap-1.5">
            <svg
              className="w-5 h-2 flex-shrink-0"
              viewBox="0 0 20 8"
              aria-hidden="true"
            >
              {[
                { stroke: colors.routeCasing, width: 4 },
                { stroke: colors.routeSea, width: 1.8 },
              ].map(({ stroke, width }) => (
                <path
                  key={width}
                  d="M2 4 Q4 1.5 6.5 4 Q8.5 6.5 11 4 Q13.5 1.5 15.5 4 Q17 5.6 18 4"
                  fill="none"
                  stroke={stroke}
                  strokeWidth={width}
                  strokeLinecap="round"
                />
              ))}
            </svg>
            <span className="map-glass-muted">Sea</span>
          </li>
          <li className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0 border-2"
              style={{
                backgroundColor: colors.airportFill,
                borderColor: colors.airportRing,
              }}
              aria-hidden="true"
            />
            {/* "Stop", not "Airport": since land travel a dot can be a
                city you took a train or drive to. */}
            <span className="map-glass-muted">Stop</span>
          </li>
        </>
      )}
    </ul>
  );
}

/**
 * Map key, pinned to the bottom-left corner of the canvas.
 *
 * It used to sit in a row under the controls at the top, which pushed the map
 * down and read as part of the filter UI. A corner legend is the convention
 * for a reason: it is reference material, it belongs on the map it describes,
 * and it costs no vertical space.
 *
 * Desktop only: a phone has no corner to spare, so there the same list opens
 * from the Layers button (see MapTopControls).
 */
function MapLegend({ showFlights, stats }: MapLegendProps) {
  const { map: colors } = useMapColors();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        /* private browsing: the choice lasts the session */
      }
      return next;
    });
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={toggleCollapsed}
        aria-label="Show the map legend"
        className="map-glass map-glass-hover absolute bottom-4 left-3 z-20 rounded-lg border shadow-lg px-2.5 min-h-8 flex items-center gap-1.5 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      >
        <span
          className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
          style={{ backgroundColor: colors.visited }}
          aria-hidden="true"
        />
        <span className="map-glass-muted">Legend</span>
      </button>
    );
  }

  return (
    <div className="map-glass absolute bottom-4 left-3 z-20 rounded-lg border shadow-lg px-3 py-2 pr-8">
      <button
        type="button"
        onClick={toggleCollapsed}
        aria-label="Collapse the map legend"
        className="map-glass-hover absolute top-1 right-1 w-6 h-6 flex items-center justify-center rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      >
        <svg
          className="w-3.5 h-3.5 map-glass-muted"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2.2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
      <MapLegendList showFlights={showFlights} />

      <p className="mt-1.5 pt-1.5 border-t border-ink/10 text-[11px] map-glass-muted">
        {stats.visitedCount} visited · {stats.transitCount} transit
        {showFlights &&
          ` · ${stats.flightRoutes} routes · ${stats.airports} stops`}
      </p>
    </div>
  );
}

export default memo(MapLegend);
