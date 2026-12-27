import { memo, useEffect } from 'react';
import { useIsDesktop } from '../../hooks/useMediaQuery';
import { countActiveFilters } from '../FlightMap/filterUtils';
import MapControlPanel, {
  MapLayerOptions,
  hasLayerOptions,
  type MapControlPanelProps,
} from './MapControlPanel';
import { MapLegendList } from './MapLegend';
import MapSearch from './MapSearch';

type MapTopControlsProps = MapControlPanelProps &
  React.ComponentProps<typeof MapSearch>;

/**
 * Search and layers, over the top of the map - flat and globe alike.
 *
 * On a phone it is a single row: search always at hand, and the map key and
 * filters together behind one Layers button (owner decision, 2026-12-27).
 * Three stacked boxes left little of the map to look at. The card below is
 * laid out to start under this row, so the two never meet.
 */
function MapTopControls({
  countries,
  countryCentroids,
  onGo,
  ...panel
}: MapTopControlsProps) {
  const isDesktop = useIsDesktop();
  const { isOpen, onOpenChange } = panel;
  const isPhonePanelOpen = isOpen && !isDesktop;
  const activeCount = countActiveFilters(panel.filters);

  useEffect(() => {
    if (!isPhonePanelOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isPhonePanelOpen, onOpenChange]);

  const search = (
    <MapSearch
      countries={countries}
      countryCentroids={countryCentroids}
      onGo={onGo}
    />
  );

  if (isDesktop) {
    return (
      <div className="absolute top-3 left-3 w-[30rem] z-30 flex flex-col gap-2">
        {search}
        <MapControlPanel {...panel} />
      </div>
    );
  }

  return (
    <div className="absolute top-3 left-3 right-3 md:right-auto md:w-[30rem] z-30 flex flex-col gap-2">
      <div className="flex gap-2">
        {/* One thing open at a time: results would land on the panel. */}
        <div
          className="flex-1 min-w-0"
          onFocus={() => isOpen && onOpenChange(false)}
        >
          {search}
        </div>
        <button
          type="button"
          onClick={() => onOpenChange(!isOpen)}
          aria-expanded={isOpen}
          aria-controls="map-layers"
          className={`map-glass map-glass-hover flex-shrink-0 min-h-11 px-3 rounded-xl border shadow-lg flex items-center gap-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
            isOpen ? 'ring-2 ring-brand-500' : ''
          }`}
        >
          <svg
            className="w-4 h-4 map-glass-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 3 3 8l9 5 9-5-9-5z" />
            <path d="m3 12.5 9 5 9-5" />
            <path d="m3 17 9 5 9-5" />
          </svg>
          Layers
          {/* Teal: "the view is filtered", not "press me". */}
          {activeCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-secondary-600 text-white text-xs font-semibold">
              {activeCount}
              <span className="sr-only"> active filters</span>
            </span>
          )}
        </button>
      </div>

      {isOpen && (
        <div
          id="map-layers"
          role="region"
          aria-label="Layers"
          className="rise-in map-glass rounded-xl border shadow-xl px-4 py-3 space-y-3 max-h-[60dvh] overflow-y-auto overscroll-contain scrollbar-thin"
        >
          <MapLegendList showFlights={panel.settings.showFlights} />
          {hasLayerOptions(panel) && (
            <div className="space-y-3 border-t border-ink/15">
              <MapLayerOptions {...panel} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default memo(MapTopControls);
