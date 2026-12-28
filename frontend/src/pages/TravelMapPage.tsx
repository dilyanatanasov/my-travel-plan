import { useState, useMemo, useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import TravelMap from '../components/TravelMap';
import SectionRail from '../components/AppShell/SectionRail';
import MobileTabBar from '../components/AppShell/MobileTabBar';
import SectionPanel from '../components/AppShell/SectionPanel';
import LazyBoundary from '../components/LazyBoundary';
import {
  CountriesPanel,
  FlightStats,
  JourneysPanel,
  MAP_SCREEN_PARTS,
  OverviewPanel,
  PlayPanel,
  SharePanel,
} from '../lazyParts';
import { preloadWhenIdle } from '../lib/lazyPart';
import { loadWorldAtlas } from '../lib/worldAtlas';
import MapPeekBar from '../components/AppShell/MapPeekBar';
import MapTour from '../components/TravelMap/MapTour';
import { useGetFlightSummaryQuery } from '../features/flights/flightsApi';
import { useMilestones } from '../features/milestones/useMilestones';
import { useDailyNudge } from '../features/daily/useDailyNudge';
import { continentProgress } from '../features/stats/continentProgress';
import { getSection, type SectionId } from '../components/AppShell/sections';
import {
  useGetCountriesQuery,
  useGetVisitsQuery,
} from '../features/visits/visitsApi';
import { useVisitActions } from '../features/visits/useVisitActions';
import { useToast } from '../components/Toast/ToastProvider';
import { track } from '../lib/analytics';
import { useSectionDwell } from '../lib/useSectionDwell';
import { useIsDesktop } from '../hooks/useMediaQuery';
import { MapFocusProvider } from '../features/map/MapFocusContext';
import type { Country } from '../types';


/** One-time "add the flight?" toast after the first country is marked. */
const FLIGHT_NUDGE_KEY = 'mycontrail-flight-nudge-shown';

/** Visited countries, excluding transit - the same rule the Overview uses. */
function overviewStatsCountForMilestones(
  visits: { visitType?: string | null; country?: { isTerritory?: boolean } }[]
): number {
  return visits.filter((visit) => {
    const type = visit.visitType || 'trip';
    // Trips, homes and lived-in: transit never counted, and a wishlist
    // entry is a dream, not a milestone. Territories are bonus places -
    // "30 countries" must mean thirty countries.
    if (visit.country?.isTerritory) return false;
    return type === 'trip' || type === 'home' || type === 'lived';
  }).length;
}

function TravelMapPage() {
  // Null means "no panel" - the map gets the whole canvas. Countries opens by
  // default on desktop because it is the primary action; mobile starts closed
  // so the first thing you see is your map.
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);
  const isDesktop = useIsDesktop();
  const [isGlobe, setIsGlobe] = useState(false);

  /*
    The header logo links to '/', but sections are shell state, not routes -
    so with a panel open the click "did nothing" (owner report, 2026-08-17).
    Every navigation pushes a new location.key even to the same path; treat
    it as "take me to the map" and clear the panel.
  */
  const location = useLocation();
  useEffect(() => {
    /*
      ...unless the navigation ASKED for a panel. The header's Play chip
      is a Link (sections are shell state, not routes - see above), so it
      carries the request in navigation state rather than in the URL.
    */
    const requested = (location.state as { section?: SectionId } | null)
      ?.section;
    setActiveSection(requested ?? null);
    // The key alone: going Back out of a map card re-reads the same entry
    // with a fresh copy of its state, which is not a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  // The other parts of this screen, once the map is done with the network.
  useEffect(() => {
    let cancel: (() => void) | null = null;
    let isGone = false;
    loadWorldAtlas()
      .catch(() => undefined)
      .then(() => {
        if (!isGone) cancel = preloadWhenIdle(MAP_SCREEN_PARTS);
      });
    return () => {
      isGone = true;
      cancel?.();
    };
  }, []);

  // "Where do they stay the most" - null section means the bare map.
  useSectionDwell(activeSection ?? 'map');

  const { data: countries = [] } = useGetCountriesQuery();
  const { data: visits = [], isLoading: visitsLoading } = useGetVisitsQuery();
  // The initial view needs only a flight count and total distance, so it uses
  // the cheap summary endpoint rather than the full stats payload (which loads
  // every journey with its legs and airports). The Stats panel still fetches
  // the full stats when opened.
  const { data: flightSummary } = useGetFlightSummaryQuery();
  const { changeCountry, undoChange, removeVisitWithUndo } = useVisitActions();
  const { showToast } = useToast();

  const handleAddCountry = useCallback(
    (country: Country) => {
      // kind only - never which country (analytics privacy rule).
      track('map_interact', { kind: 'country_open' });
      const undo = changeCountry(country, {});
      /*
        One-time flights nudge, at the moment of highest intent: they just
        marked somewhere they've been. Phrased as a question because flights
        are optional - bus, train and ship travellers have already done
        everything they need by adding it (user decision, 2026-08-13).
      */
      if (!localStorage.getItem(FLIGHT_NUDGE_KEY)) {
        localStorage.setItem(FLIGHT_NUDGE_KEY, '1');
        showToast(`Added ${country.name} - got there by plane?`, {
          durationMs: 8000,
          key: `visit-${country.id}`,
          action: {
            label: 'Add the flight',
            onAction: () => setActiveSection('flights'),
          },
        });
        return;
      }
      showToast(`Added ${country.name}`, {
        key: `visit-${country.id}`,
        action: { label: 'Undo', onAction: () => undoChange(undo) },
      });
    },
    [changeCountry, undoChange, showToast],
  );

  /*
    Celebrate thresholds as they are crossed. Placed here because this is the
    only component that already holds every total, and because the share
    screen it offers is a sibling section rather than a route.
  */
  const continentRows = useMemo(
    () => continentProgress(countries, visits),
    [countries, visits],
  );

  useMilestones({
    countries: overviewStatsCountForMilestones(visits),
    distanceKm: flightSummary?.totalDistanceKm ?? 0,
    flights: flightSummary?.totalFlights ?? 0,
    continents: continentRows,
    onShare: () => setActiveSection('share'),
  });

  // A streak-holder who has not played today gets one gentle reminder.
  useDailyNudge();

  const overviewStats = useMemo(() => {
    /*
      Territories are bonus places: markable and painted, but "X of the
      world" counts sovereign countries on BOTH sides of the fraction, so
      marking Puerto Rico never moves a percentage whose denominator
      excludes it. The bonus count gets its own quiet mention instead.
    */
    const visited = visits.filter((v) => {
      const type = v.visitType || 'trip';
      return type === 'trip' || type === 'home' || type === 'lived';
    });
    const tripCount = visited.filter((v) => !v.country?.isTerritory).length;
    const totalCountries = countries.filter((c) => !c.isTerritory).length;
    const homeCountry = visits.find((v) => v.visitType === 'home');
    return {
      tripCount,
      territoryCount: visited.filter((v) => v.country?.isTerritory).length,
      transitCount: visits.filter((v) => v.visitType === 'transit').length,
      worldPercent:
        totalCountries > 0
          ? Math.round((tripCount / totalCountries) * 1000) / 10
          : 0,
      totalCountries,
      homeCountry: homeCountry?.country?.name || 'Not set',
    };
  }, [visits, countries]);

  // Selecting the active section again closes it, so the map can be cleared
  // without hunting for a close button.
  const handleSelectSection = useCallback((id: SectionId) => {
    setActiveSection((current) => (current === id ? null : id));
  }, []);

  const openJourneyForm = useCallback(() => setActiveSection('flights'), []);

  const section = activeSection ? getSection(activeSection) : null;
  const isFullView = Boolean(section?.fullView);

  const panelContent = (() => {
    switch (activeSection) {
      case 'overview':
        return (
          <OverviewPanel
            countries={countries}
            visits={visits}
            tripCount={overviewStats.tripCount}
            territoryCount={overviewStats.territoryCount}
            transitCount={overviewStats.transitCount}
            worldPercent={overviewStats.worldPercent}
            totalCountries={overviewStats.totalCountries}
            homeCountry={overviewStats.homeCountry}
          />
        );

      case 'share':
        return <SharePanel />;

      case 'play':
        return <PlayPanel />;

      case 'countries':
        return (
          <CountriesPanel
            countries={countries}
            visits={visits}
            isLoading={visitsLoading}
            onAddCountry={handleAddCountry}
            changeCountry={changeCountry}
            removeVisitWithUndo={removeVisitWithUndo}
          />
        );

      case 'flights':
        return <JourneysPanel />;

      case 'stats':
        return <FlightStats />;

      default:
        return null;
    }
  })();

  // One source for both layouts: full-view covers the map, the dock sits
  // beside it, but the content is the same component either way. Keyed, so a
  // part that failed to load does not leave its message in the next section.
  const sectionBody = (
    <LazyBoundary key={activeSection}>{panelContent}</LazyBoundary>
  );

  // On a phone a section takes the whole screen. A half-height sheet left the
  // forms cramped and the map above it largely covered by the filter card
  // anyway, so the map was paying rent it could not afford.
  const isMapCovered = section !== null && (!isDesktop || isFullView);

  return (
    // Closing the section on focus is what puts the map on screen in time to
    // watch the new route fly.
    <MapFocusProvider onFocus={() => setActiveSection(null)}>
    <div className="h-full flex">
      <SectionRail
        activeSection={activeSection}
        onSelect={handleSelectSection}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex-1 min-h-0 flex">
          <div className="flex-1 min-w-0 relative">
            {/*
              The map stays mounted under a section that covers it. Taking it
              down meant rebuilding every country on the way back, and losing
              the place you had zoomed to. Hidden, it is neither painted nor
              reachable by keyboard or screen reader.
            */}
            <div className={`absolute inset-0 ${isMapCovered ? 'invisible' : ''}`}>
              <TravelMap
                isCovered={isMapCovered}
                onOpenJourneyForm={openJourneyForm}
                onGlobeModeChange={setIsGlobe}
              />
              {/*
                One tour instead of two hint cards (friend feedback,
                2026-08-17): the old empty-map hint and the gesture hint
                overlapped and said half of this each. Once per device.
              */}
              <MapTour />

              <MapPeekBar
                countriesVisited={overviewStats.tripCount}
                worldPercent={overviewStats.worldPercent}
                journeys={flightSummary?.totalJourneys ?? 0}
                overlandKm={flightSummary?.overlandDistanceKm ?? 0}
                onGlobe={isGlobe}
                onOpenOverview={() => setActiveSection('overview')}
              />
            </div>

            {isMapCovered && (
              // Keyed so switching section starts at the top rather than
              // inheriting the previous section's scroll offset.
              <div
                key={activeSection}
                className="absolute inset-0 overflow-y-auto overscroll-contain bg-canvas"
              >
                {section?.poster ? (
                  <div className="relative min-h-full">
                    <h2 className="sr-only">{section.label}</h2>
                    {sectionBody}
                    <button
                      type="button"
                      onClick={() => setActiveSection(null)}
                      className="absolute top-4 right-4 z-10 min-h-11 px-4 rounded-full text-sm font-semibold bg-[#fdf3e3] text-[#201e1d] hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#ffd23f]"
                    >
                      Back to map
                    </button>
                  </div>
                ) : (
                <div className="max-w-5xl mx-auto p-4 sm:p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h2 className="font-display font-normal text-2xl text-ink">
                      {section?.label}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection(null)}
                      className="flex-shrink-0 min-h-11 px-3 rounded-lg text-sm font-medium text-brand-700 hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      Back to map
                    </button>
                  </div>
                  {sectionBody}
                </div>
                )}
              </div>
            )}
          </div>

          {/* Desktop keeps the map visible with the section docked beside it. */}
          {isDesktop && section && !isFullView && (
            <SectionPanel
              variant="dock"
              title={section.label}
              isOpen
              onClose={() => setActiveSection(null)}
              flush={section.poster}
            >
              {sectionBody}
            </SectionPanel>
          )}
        </div>

        <MobileTabBar
          activeSection={activeSection}
          onSelect={handleSelectSection}
        />
      </div>
    </div>
    </MapFocusProvider>
  );
}

export default TravelMapPage;
