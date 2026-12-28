import { memo, useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { ComposableMap, ZoomableGroup } from 'react-simple-maps';
import {
  useGetVisitsQuery,
  useGetCountriesQuery,
} from '../../features/visits/visitsApi';
import { useVisitActions } from '../../features/visits/useVisitActions';
import type { VisitChange } from '../../features/visits/visitWrites';
import { track } from '../../lib/analytics';
import type { Country, Visit, FlightJourney, Airport } from '../../types';
import {
  useGetFlightsQuery,
  useGetLegPhotoIdsQuery,
} from '../../features/flights/flightsApi';
import PostcardMarker from './PostcardMarker';
import {
  aggregateRoutes,
  extractUniqueAirports,
  countAirportVisits,
  legEndpoints,
  legFramingPoints,
} from '../FlightMap/routeUtils';
import { applyFilters, extractFilterOptions } from '../FlightMap/filterUtils';
import { DEFAULT_FILTERS, type FlightFilters } from '../FlightMap/filterTypes';
import FlightRoutes from '../FlightMap/FlightRoutes';
import AirportMarkers from '../FlightMap/AirportMarkers';
import RouteTooltip from '../FlightMap/RouteTooltip';
import JourneyHighlight from '../FlightMap/JourneyHighlight';
import ArrivalChip from '../FlightMap/ArrivalChip';
import SelectedJourneyCard from './SelectedJourneyCard';
import ContrailLoader from '../ContrailLoader';
import LazyBoundary from '../LazyBoundary';
import { GlobeView, TripShareDialog } from '../../lazyParts';
import { readGlobeMode, saveGlobeMode } from './globeMode';
import { useToast } from '../Toast/ToastProvider';
import type { TravelMapSettings } from './MapControlPanel';
import MapTopControls from './MapTopControls';
import MapZoomControls from './MapZoomControls';
import MapLegend from './MapLegend';
import { useMapViewport } from './useMapViewport';
import { useMapFocus } from '../../features/map/MapFocusContext';
import { useMapColors } from '../../theme/mapColors';
import CountryTooltip from './CountryTooltip';
import { useIsDesktop, useMediaQuery } from '../../hooks/useMediaQuery';
import { buildCountryDisplayMap } from './countryColors';
import CountriesLayer from './CountriesLayer';
import CountryDetailCard from './CountryDetailCard';
import {
  useJourneyReplay,
  journeyFlightSeconds,
  legFlightSeconds,
  STOP_PAUSE_SECONDS,
} from './useJourneyReplay';
import { useReplayAudio } from './useReplayAudio';
import { useReplayOrchestration } from './useReplayOrchestration';
import { useSearchLanding } from './useSearchLanding';
import {
  useCountryInteraction,
  type OpenCountryCard,
} from './useCountryInteraction';
import { useBackToClose } from './useBackToClose';
import ReplayControl from './ReplayControl';
import RouteChooser from './RouteChooser';
import StopDetailCard from './StopDetailCard';
import type { AggregatedRoute } from '../FlightMap/routeUtils';
import { fitToPoints, keepWorldInView, type LonLat } from './fitBounds';
import { useTripEntry } from '../../features/tripEntry/useTripEntry';
import TripEntryLayer from '../../features/tripEntry/TripEntryLayer';
import TripEntrySheet from '../../features/tripEntry/TripEntrySheet';
import AddFlightButton from '../../features/tripEntry/AddFlightButton';


const MIN_ZOOM = 1;
/**
 * 24, raised twice from the original 8.
 *
 * Eight filled the screen with a continent; sixteen pulled apart a cluster
 * of European airports; twenty-four was for reading one metro area's
 * routes. Land travel raised it again (owner, 2026-08-18): a 35 km
 * Geneva-Annecy drive needs sixty-ish before its line is comfortably
 * clickable. The 50m topology holds up better at this range than the
 * old 110m did at twenty-four, and what you are reading up here is the
 * routes and stop labels, not the shape of a bay.
 */
const MAX_ZOOM = 64;

/**
 * Slightly west of centre on desktop, so the landmass sits right of the
 * control card pinned to the top-left corner. On a phone that card spans the
 * full width, so there is nothing to dodge and the map is simply centred.
 */
const DESKTOP_CENTER: [number, number] = [-12, 0];
const NARROW_CENTER: [number, number] = [0, 0];

const DEFAULT_SETTINGS: TravelMapSettings = {
  showCountries: true,
  showFlights: true,
  showAirports: true,
};

/** The map itself, as opposed to the cards and controls floating over it. */
function isOnMap(target: EventTarget): boolean {
  return target instanceof Element && target.closest('.rsm-svg') !== null;
}

interface TravelMapProps {
  /** A section is over the whole map, which stays mounted but hidden. */
  isCovered?: boolean;
  /** Opens the full journey form, for what adding on the map leaves out. */
  onOpenJourneyForm?: () => void;
}

function TravelMap({
  isCovered = false,
  onOpenJourneyForm,
}: TravelMapProps) {
  // Data queries
  const { data: visits = [] } = useGetVisitsQuery();
  const { data: countries = [] } = useGetCountriesQuery();
  const { data: flights = [] } = useGetFlightsQuery();

  const { changeCountry, undoChange, removeVisitWithUndo } = useVisitActions();
  const { showToast } = useToast();

  // State
  const [settings, setSettings] = useState<TravelMapSettings>(DEFAULT_SETTINGS);

  /*
    Globe mode is strictly additive: the flat map stays the default and the
    primary experience, and everything below this component's return branch
    is untouched by the mode being off. When it is on, GlobeView takes the
    canvas and this component keeps owning the data, settings, filters and
    the replay clock — so switching modes never loses state.
  */
  const [globeMode, setGlobeMode] = useState<boolean>(readGlobeMode);
  const handleGlobeModeChange = useCallback((on: boolean) => {
    setGlobeMode(on);
    saveGlobeMode(on);
    // Which mode, never what it shows.
    track('map_interact', { kind: on ? 'globe-on' : 'globe-off' });
  }, []);
  const [filters, setFilters] = useState<FlightFilters>(DEFAULT_FILTERS);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  // Collapsed by default: this is a card floating over the map, so opening it
  // by default would cover the thing the user came to look at.
  const [isControlPanelOpen, setIsControlPanelOpen] = useState(false);

  /**
   * Hover only exists on a pointer that can hover. On touch the browser fires
   * synthetic mouse events on tap, which made the cursor-following route
   * tooltip flash in a spot the finger was already covering — and the same
   * information is already in the card at the bottom.
   */
  const canHover = useMediaQuery('(pointer: fine)');
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);

  const handleCountryHover = useCallback(
    (name: string | null, event?: React.MouseEvent) => {
      if (!canHover) return;
      setHoveredCountry(name);
      if (event && name) {
        setTooltipPosition({ x: event.clientX, y: event.clientY });
      }
    },
    [canHover]
  );


  // The map fills whatever the shell leaves it, so the viewBox follows the
  // measured container rather than a breakpoint preset.
  const { map: colors } = useMapColors();
  const { ref: containerRef, viewport } = useMapViewport<HTMLDivElement>();
  const { width, height, scale, markerScale, isNarrow } = viewport;

  // Zoom is controlled so the +/- buttons and d3's own gestures stay in sync.
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const lastZoomRef = useRef(MIN_ZOOM);
  // Country centroids + bounding boxes, reported by the geography layer once
  // it loads. Bounds power search fit-zoom; centroids power data framing.
  const [countryCentroids, setCountryCentroids] = useState<
    Map<string, LonLat>
  >(new Map());
  const [countryBounds, setCountryBounds] = useState<
    Map<string, [LonLat, LonLat]>
  >(new Map());

  const handleCentroids = useCallback(
    (
      centroids: Map<string, LonLat>,
      bounds?: Map<string, [LonLat, LonLat]>,
    ) => {
      setCountryCentroids(centroids);
      if (bounds) setCountryBounds(bounds);
    },
    [],
  );
  const [center, setCenter] = useState<[number, number]>(DESKTOP_CENTER);
  // Track whether the user has moved the map; until then, follow the
  // breakpoint's default centre rather than stranding a phone off-centre.
  const [hasMovedMap, setHasMovedMap] = useState(false);

  const defaultCenter = isNarrow ? NARROW_CENTER : DESKTOP_CENTER;

  /*
    The view the map opened with, so Reset can return to it.

    A ref rather than state: it is computed further down, after the airports
    and country centroids it depends on, but Reset is defined up here. Reading
    it through a ref avoids reordering half the component around a callback
    that only fires on a button press.
  */
  const openingViewRef = useRef<{ center: LonLat; zoom: number }>({
    center: defaultCenter,
    zoom: MIN_ZOOM,
  });

  /*
    The cards share one berth, so opening any of them closes the others.
    The country is held by ISO code rather than as the visit, so its card
    survives the visit being replaced when its type changes.
  */
  const [countryCard, setCountryCard] = useState<OpenCountryCard | null>(null);
  const [openStop, setOpenStop] = useState<Airport[] | null>(null);
  // The journey highlighted by clicking one of its routes.
  const [selectedJourney, setSelectedJourney] = useState<FlightJourney | null>(
    null
  );
  const [hoveredRoute, setHoveredRoute] = useState<AggregatedRoute | null>(null);

  /*
    The tap chooser (owner pick, 2026-08-18): a tap where several route
    hit strokes stack opens a "which did you mean" popover instead of
    selecting whichever painted last - including the country buried
    under the bundle.
  */
  const [routeChooser, setRouteChooser] = useState<{
    candidates: AggregatedRoute[];
    point: { x: number; y: number };
    countryIso: string | null;
  } | null>(null);

  const isDesktop = useIsDesktop();
  /** Adding a flight on the map: one more card in the shared berth. */
  const entry = useTripEntry({ flights, visits, countries });
  const { close: closeEntry, open: openEntrySheet } = entry;
  const closeCards = useCallback(() => {
    closeEntry();
    // On a phone the layers panel is one more card over the map.
    if (!isDesktop) setIsControlPanelOpen(false);
    setCountryCard(null);
    setOpenStop(null);
    setSelectedJourney(null);
    // The tooltip follows the cursor's LAST hover, and deselecting does
    // not re-fire hover events, so it would stay glued to the pointer.
    setHoveredRoute(null);
  }, [isDesktop, closeEntry]);
  const openCountryCard = useCallback(
    (card: OpenCountryCard) => {
      closeCards();
      setCountryCard(card);
    },
    [closeCards],
  );
  const selectJourney = useCallback(
    (journey: FlightJourney | null) => {
      closeCards();
      setSelectedJourney(journey);
    },
    [closeCards],
  );

  /*
    Replay draws one journey at a time, in date order, reusing the same
    JourneyHighlight the map already uses for a selected route — so the plane,
    the arc and the direction all come for free.
  */
  const replay = useJourneyReplay(flights);

  /*
    Nothing may go on behind a section that covers the map: a replay would
    keep humming, and an open card would take the next Back for itself.
  */
  const { stop: stopReplay } = replay;
  useEffect(() => {
    if (!isCovered) return;
    stopReplay();
    closeCards();
    setHoveredCountry(null);
    setRouteChooser(null);
  }, [isCovered, stopReplay, closeCards]);

  /*
    The replay narrates EVERYTHING, so pressing Play clears whatever filters
    or hidden layers are active (user decision, 2026-08-13): replaying with
    routes filtered out animated a plane along paths that were not there.
    Only the UI's start is wrapped — effects keep the raw replay object.
  */
  const replayForUi = useMemo(
    () => ({
      ...replay,
      start: () => {
        setFilters(DEFAULT_FILTERS);
        setSettings(DEFAULT_SETTINGS);
        replay.start();
      },
    }),
    [replay],
  );

  /** The journey whose boarding-pass dialog is open (trip share). */
  const [shareJourney, setShareJourney] = useState<FlightJourney | null>(null);

  /**
   * Distinguishes a tap from the end of a drag.
   *
   * d3-zoom pans on pointer drag, and the browser still fires a click on
   * whatever sits under the finger when it lifts. Without this, panning the
   * map to look around toggled whichever country you happened to release
   * over. Measured in client pixels and evaluated in the capture phase, so it
   * is set before any child's own click handler runs.
   */
  const pointerDownAtRef = useRef<{
    x: number;
    y: number;
    pointerType: string;
  } | null>(null);
  const wasDragRef = useRef(false);
  /** Set by handlers that acted on a click, so the container does not also clear. */
  const clickConsumedRef = useRef(false);

  /** A press that only put the route chooser away; its click does nothing. */
  const dismissedChooserRef = useRef(false);
  const isChooserOpenRef = useRef(false);

  const handlePointerDownCapture = useCallback((event: React.PointerEvent) => {
    // A new gesture owes nothing to the last one: a long press that never
    // got its click would otherwise swallow the next tap.
    clickConsumedRef.current = false;
    dismissedChooserRef.current =
      isChooserOpenRef.current && isOnMap(event.target);
    pointerDownAtRef.current = {
      x: event.clientX,
      y: event.clientY,
      pointerType: event.pointerType,
    };
    wasDragRef.current = false;
  }, []);

  const handleClickCapture = useCallback((event: React.MouseEvent) => {
    if (dismissedChooserRef.current) {
      dismissedChooserRef.current = false;
      event.stopPropagation();
      return;
    }
    const start = pointerDownAtRef.current;
    if (!start) return;
    const distance = Math.hypot(
      event.clientX - start.x,
      event.clientY - start.y
    );
    /**
     * A finger travels much further than a mouse on what the user means as a
     * single tap. At a flat 6px, ordinary thumb wobble was being read as a
     * pan, which silently swallowed taps — selecting and dismissing a journey
     * both failed intermittently on a phone while working perfectly with a
     * mouse. 14px is in line with the platform conventions (iOS ~10pt,
     * Android 8dp scaled), and still far below a deliberate drag.
     */
    const slop = start.pointerType === 'touch' ? 14 : 6;
    wasDragRef.current = distance > slop;
  }, []);

  const handleMoveEnd = useCallback(
    (position: { coordinates: [number, number]; zoom: number }) => {
      // One event per settled gesture; zoom vs pan by whether zoom changed.
      // Coordinates are never sent — where someone looks is travel data.
      track('map_interact', {
        kind: position.zoom !== lastZoomRef.current ? 'zoom' : 'pan',
      });
      lastZoomRef.current = position.zoom;
      setZoom(position.zoom);
      setCenter(position.coordinates);
      setHasMovedMap(true);
    },
    []
  );

  /* Search landings (camera fit, country blink, airport ping) live in
     useSearchLanding; framing a result counts as a deliberate move, so the
     data framing stops overriding it. */
  /*
    The landing glides instead of cutting (2026-08-14, user request after
    feeling the globe's animated fly-to): the replay's transform transition
    is borrowed for just over one transition's length, then dropped so
    ordinary panning stays immediate. State, not a ref — the className has
    to re-render on and off.
  */
  const [searchGlide, setSearchGlide] = useState(false);
  const glideTimerRef = useRef<number | null>(null);
  const handleSearchFrame = useCallback((frameCenter: LonLat, frameZoom: number) => {
    setSearchGlide(true);
    if (glideTimerRef.current) window.clearTimeout(glideTimerRef.current);
    glideTimerRef.current = window.setTimeout(() => setSearchGlide(false), 750);
    setCenter(frameCenter);
    setZoom(frameZoom);
    setHasMovedMap(true);
  }, []);
  const { searchBlinkIso, searchPing, handleSearchGo } = useSearchLanding({
    countryBounds,
    onFrame: handleSearchFrame,
    onOpenCountry: useCallback(
      (isoCode: string | null) => {
        if (isoCode) openCountryCard({ isoCode, marking: false, undo: null });
        else closeCards();
      },
      [openCountryCard, closeCards],
    ),
  });

  const handleResetView = useCallback(() => {
    // Back to the view the map opened with, not [0,0] — otherwise "reset"
    // lands somewhere the user has never seen.
    const opening = openingViewRef.current;
    setZoom(opening.zoom);
    setHasMovedMap(false);
    setCenter(opening.center);
  }, []);

  const clearSelection = useCallback(() => {
    clickConsumedRef.current = true;
    closeCards();
  }, [closeCards]);

  /**
   * A tap on the map that nothing else handled puts away whatever is open.
   *
   * Handled at the container so every gap in the map behaves the same way,
   * including gaps added later. Taps on the floating cards and controls also
   * bubble up here, and those must not count as "outside".
   */
  const handleContainerClick = useCallback(
    (event: React.MouseEvent) => {
      const consumed = clickConsumedRef.current;
      clickConsumedRef.current = false;
      if (consumed || wasDragRef.current || !isOnMap(event.target)) return;
      // A stray tap must not throw away a trip that is half written.
      if (entryRef.current.isOpen && entryRef.current.text) return;
      closeCards();
    },
    [closeCards],
  );

  isChooserOpenRef.current = routeChooser !== null;
  const closeRouteChooser = useCallback(() => setRouteChooser(null), []);

  const handleAmbiguousTap = useCallback(
    (
      candidates: AggregatedRoute[],
      point: { x: number; y: number },
      countryIso: string | null,
    ) => {
      if (wasDragRef.current || replay.isActive) return;
      clickConsumedRef.current = true;
      setRouteChooser({ candidates, point, countryIso });
    },
    [replay.isActive],
  );

  const handleSelectRoute = useCallback((route: AggregatedRoute) => {
    if (wasDragRef.current) return;
    // The replay owns the map while it runs — same rule the countries
    // follow. Selecting a route mid-replay stacked a second highlighted
    // journey on top of the narration.
    if (replay.isActive || entry.isOpen) return;
    // Stops the container handler below from immediately clearing what this
    // click just selected.
    clickConsumedRef.current = true;
    // A route can belong to several journeys; the most recent is the most
    // likely thing someone is asking about.
    const journey = [...route.flights].sort((a, b) => {
      const aDate = a.journeyDate ? new Date(a.journeyDate).getTime() : 0;
      const bDate = b.journeyDate ? new Date(b.journeyDate).getTime() : 0;
      return bDate - aDate;
    })[0];
    selectJourney(journey ?? null);
  }, [entry.isOpen, replay.isActive, selectJourney]);

  const entryRef = useRef(entry);
  entryRef.current = entry;

  /** Marker tap opens the stop card - gesture-guarded, berth-exclusive. */
  const handleSelectStop = useCallback(
    (stops: Airport[]) => {
      if (wasDragRef.current || replay.isActive || stops.length === 0) return;
      clickConsumedRef.current = true;
      if (entryRef.current.isOpen) {
        // The globe has no layer of its own for this; its stops still count.
        const airport = stops.find((stop) => stop.id > 0);
        if (airport) entryRef.current.addStop(airport);
        return;
      }
      closeCards();
      setOpenStop(stops);
    },
    [replay.isActive, closeCards],
  );

  // Build country display map from visits
  const countryDisplayMap = useMemo(() => buildCountryDisplayMap(visits), [visits]);

  // Build lookup maps
  const countryByIsoCode = useMemo(() => {
    const map = new Map<string, Country>();
    countries.forEach((c) => {
      map.set(c.isoCode, c);
    });
    return map;
  }, [countries]);

  // Keyed by country so a removal can be undone with the full record — the
  // date, notes and visit type would otherwise be lost on a single mis-tap.
  const visitByCountryId = useMemo(() => {
    const map = new Map<number, Visit>();
    visits.forEach((v) => {
      map.set(v.countryId, v);
    });
    return map;
  }, [visits]);

  // Flight data with filters
  const filterOptions = useMemo(() => extractFilterOptions(flights), [flights]);
  const filteredFlights = useMemo(
    () => applyFilters(flights, filters),
    [flights, filters]
  );
  const routes = useMemo(() => aggregateRoutes(filteredFlights), [filteredFlights]);
  const airports = useMemo(
    () => extractUniqueAirports(filteredFlights),
    [filteredFlights]
  );
  const airportVisitCounts = useMemo(
    () => countAirportVisits(filteredFlights),
    [filteredFlights]
  );
  const maxRouteCount = Math.max(...routes.map((r) => r.count), 1);

  // Stats
  const stats = useMemo(() => {
    const visitedCount = visits.filter((v) => {
      // Default to 'trip' for existing records without visitType
      const type = v.visitType || 'trip';
      return type === 'trip' || type === 'home' || type === 'lived';
    }).length;
    const transitCount = visits.filter((v) => v.visitType === 'transit').length;
    return {
      visitedCount,
      transitCount,
      totalCountries: countries.length,
      flightRoutes: routes.length,
      airports: airports.length,
    };
  }, [visits, countries, routes, airports]);

  /*
    What the map says to someone who cannot see it.

    Built from the same numbers the legend renders, so a change to one shows
    up in the other. The pointer to the Countries section is the important
    part: a description of a map is not equivalent access, but a route to the
    list that does the same job is.
  */
  const mapSummary = useMemo(() => {
    // Anonymous visitors get a 401 on /countries, so the total is 0 until
    // they write something. "0 of 0 countries visited" reads as a broken app
    // rather than an empty one.
    if (stats.totalCountries === 0) {
      return 'World map. No countries marked yet. Use the Countries section to add one.';
    }
    const parts = [
      `World map. ${stats.visitedCount} of ${stats.totalCountries} countries visited`,
    ];
    if (stats.transitCount > 0) {
      parts.push(`${stats.transitCount} visited in transit only`);
    }
    if (stats.flightRoutes > 0) {
      parts.push(
        `${stats.flightRoutes} flight ${stats.flightRoutes === 1 ? 'route' : 'routes'} across ${stats.airports} airports`
      );
    }
    return `${parts.join('. ')}. Use the Countries section to add, change or remove a country.`;
  }, [stats]);

  /* What a tap or a hold means lives in useCountryInteraction; the drag and
     consumed refs stay here because the whole container shares them. */
  /*
    Until it is moved, the view follows the user's own places. Marking one
    would then slide the map and put the next country somewhere else than
    where they were about to tap, so a tap holds the view still first.
  */
  const openTappedCountry = useCallback(
    (card: OpenCountryCard) => {
      if (!hasMovedMap) {
        setCenter(openingViewRef.current.center);
        setZoom(openingViewRef.current.zoom);
        setHasMovedMap(true);
      }
      openCountryCard(card);
    },
    [hasMovedMap, openCountryCard],
  );
  const handleAddCountry = useCallback(
    (country: Country) => changeCountry(country, {}),
    [changeCountry],
  );
  const { handleCountryClick, handleCountryLongPress, pickCountry } =
    useCountryInteraction({
      countryByIsoCode,
      visitByCountryId,
      onAdd: handleAddCountry,
      isBlocked: Boolean(selectedJourney) || replay.isActive || entry.isOpen,
      isReading:
        openStop !== null ||
        (isControlPanelOpen && !isDesktop) ||
        (countryCard ? !countryCard.marking : false),
      wasDragRef,
      clickConsumedRef,
      onOpenCard: openTappedCountry,
      onCloseCards: closeCards,
    });

  /*
    The replay's narration state — revealed countries, landing flash, airport
    pop, year chip, played-so-far routes — lives in useReplayOrchestration.
  */
  // Stops with photos, so the replay can schedule their postcards.
  const { data: legPhotoData } = useGetLegPhotoIdsQuery();
  const photoLegIds = useMemo(
    () => new Set(legPhotoData?.legIds ?? []),
    [legPhotoData],
  );

  const {
    landedIsoCode,
    popAirport,
    yearChip,
    postcard,
    replayCountryDisplayMap,
    replayRoutes,
    replayMaxRouteCount,
    replayAirports,
  } = useReplayOrchestration(replay, countries, photoLegIds);

  /*
    Cockpit ambience: hum while flying, seatbelt chime per arrival. The
    chime rides the popAirport beat, so both map modes get it for free.
  */
  const { muted, toggleMuted, chime } = useReplayAudio(replay.isActive);
  const popKey = popAirport?.key;
  useEffect(() => {
    if (replay.isActive && popKey !== undefined) chime();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popKey]);

  /*
    Fly the camera to each journey as it plays.

    Watching a route draw itself while the whole world is in frame wastes the
    animation — at world zoom a European hop is a few pixels. Framing the
    journey is what makes it read as travel. The glide comes from a CSS
    transition on the zoom group; see .replay-camera.
  */
  useEffect(() => {
    if (!replay.isActive || !replay.current) return;
    const legs = [...(replay.current.legs ?? [])].sort(
      (a, b) => a.legOrder - b.legOrder,
    );
    if (legs.length === 0) return;

    /*
      The camera follows the legs (owner, 2026-08-18): one frame around
      the whole journey left a 35 km drive microscopic beside its
      long-haul flight. Each leg gets its own framing on the same clock
      the vehicle flies - swoop in for the drive, pull back for the
      ocean crossing - re-aimed mid-stop-pause so the glide (the
      .replay-camera transition) lands as the next leg departs. The
      fitter derives zoom from each leg's own span, capped only by the
      map's MAX_ZOOM.
    */
    const frameLeg = (leg: (typeof legs)[number]) => {
      // Endpoints plus terrain waypoints: the camera must hold the
      // ferry's detour around the cape, not just its ports. Read at
      // frame time, so a route resolving mid-replay is picked up by
      // the next leg's framing.
      const points = legFramingPoints(leg) as LonLat[];
      if (points.length === 0) return;
      const framing = fitToPoints(points, { maxZoom: MAX_ZOOM, fill: 0.55 });
      if (!framing) return;
      setCenter(framing.center);
      setZoom(framing.zoom);
      setHasMovedMap(true);
    };

    frameLeg(legs[0]);
    const timers: number[] = [];
    let elapsed = 0;
    legs.forEach((leg, index) => {
      elapsed += legFlightSeconds(Number(leg.distanceKm) || 0);
      if (index < legs.length - 1) {
        const next = legs[index + 1];
        timers.push(
          window.setTimeout(
            () => frameLeg(next),
            (elapsed + STOP_PAUSE_SECONDS / 2) * 1000,
          ),
        );
        elapsed += STOP_PAUSE_SECONDS;
      }
    });
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [replay.isActive, replay.current]);

  const isPhonePanelOpen = isControlPanelOpen && !isDesktop;

  const openCountry = countryCard
    ? (countryByIsoCode.get(countryCard.isoCode) ?? null)
    : null;
  const openCountryVisit = openCountry
    ? (visitByCountryId.get(openCountry.id) ?? null)
    : null;

  // Phones only: on a computer Back means the previous page.
  useBackToClose(
    !canHover &&
      !replay.isActive &&
      Boolean(
        openCountry ||
          openStop ||
          selectedJourney ||
          isPhonePanelOpen ||
          entry.isOpen,
      ),
    closeCards,
  );

  const handleRouteHover = useCallback(
    (route: AggregatedRoute | null, event?: React.MouseEvent) => {
      setHoveredRoute(route);
      if (event && route) {
        setTooltipPosition({ x: event.clientX, y: event.clientY });
      }
    },
    []
  );

  const handleMouseMove = useCallback(
    (event: React.MouseEvent) => {
      if (hoveredRoute || hoveredCountry) {
        setTooltipPosition({ x: event.clientX, y: event.clientY });
      }
    },
    [hoveredRoute, hoveredCountry]
  );

  /**
   * Fly a newly created journey.
   *
   * Depends on `flights` as well as the id, because the mutation invalidates
   * the Flight tag and the new journey only appears once that refetch lands —
   * looking it up on the id alone would find nothing.
   */
  const { focusedJourneyId, clearFocus } = useMapFocus();
  useEffect(() => {
    if (focusedJourneyId === null) return;
    const journey = flights.find((f) => f.id === focusedJourneyId);
    if (!journey) return;
    selectJourney(journey);
    clearFocus();
    // On the globe GlobeView turns to it; here a European trip is a dot
    // until the camera comes closer.
    const framing = fitToPoints(
      (journey.legs ?? []).flatMap(legFramingPoints) as LonLat[],
      { maxZoom: 24, fill: 0.5 },
    );
    if (framing && !globeMode) handleSearchFrame(framing.center, framing.zoom);
  }, [focusedJourneyId, flights, clearFocus, selectJourney, globeMode, handleSearchFrame]);

  // A journey that was undone or deleted has nothing left to show.
  useEffect(() => {
    setSelectedJourney((current) =>
      current && !flights.some((f) => f.id === current.id) ? null : current,
    );
  }, [flights]);

  // Highlighted airports: every stop on a selected journey, otherwise the two
  // ends of whatever route is hovered.
  const highlightedAirports = useMemo(() => {
    if (selectedJourney) {
      return (selectedJourney.legs ?? []).flatMap((leg) => {
        const endpoints = legEndpoints(leg);
        return endpoints
          ? [endpoints.departure.iataCode, endpoints.arrival.iataCode]
          : [];
      });
    }
    return hoveredRoute
      ? [hoveredRoute.departure.iataCode, hoveredRoute.arrival.iataCode]
      : [];
  }, [selectedJourney, hoveredRoute]);

  // With a journey selected, show only its airports — leaving all 39 dots up
  // would undo the clarity gained by hiding the other routes.
  const visibleAirports = useMemo(() => {
    if (!selectedJourney) return airports;
    const onJourney = new Set(highlightedAirports);
    return airports.filter((airport) => onJourney.has(airport.iataCode));
  }, [airports, selectedJourney, highlightedAirports]);

  /*
    Frame the opening view around where the user has actually been.

    A world map centred on the Atlantic is the right default for someone with
    no data and the wrong one for everyone else: a person who has only flown
    around Europe opened the app to a globe with their entire life in one
    corner. Centroids arrive with the geography, so this settles a moment
    after first paint rather than blocking it.

    (The state itself is declared near the top of the component because the
    search handler needs the bounds before this framing code runs.)
  */

  const dataFraming = useMemo(() => {
    const points: LonLat[] = [];
    for (const airport of airports) {
      points.push([airport.longitude, airport.latitude]);
    }
    for (const [iso, info] of countryDisplayMap) {
      // Transit-only countries are places you changed planes in, not places
      // you would call "been to" — they should not drag the frame.
      if (info.visitType === 'transit') continue;
      const centroid = countryCentroids.get(iso);
      if (centroid) points.push(centroid);
    }
    // maxZoom 3 keeps some surrounding context: a frame pulled tight around
    // two neighbouring countries loses the sense of where in the world it is.
    const framing = fitToPoints(points, {
      maxZoom: 3,
      fill: isNarrow ? 0.55 : 0.7,
    });
    return framing && keepWorldInView(framing, defaultCenter);
  }, [airports, countryDisplayMap, countryCentroids, isNarrow, defaultCenter]);

  const openingCenter = dataFraming?.center ?? defaultCenter;
  const openingZoom = dataFraming?.zoom ?? MIN_ZOOM;
  openingViewRef.current = { center: openingCenter, zoom: openingZoom };
  const effectiveCenter = hasMovedMap ? center : openingCenter;
  const effectiveZoom = hasMovedMap ? zoom : openingZoom;

  /*
    While a flight is being added the camera follows it: first to where trips
    usually start, then to hold the route above the sheet. Screen pixels
    become degrees through the projection's scale.
  */
  const entryFormRef = useRef<HTMLFormElement>(null);
  const entryMarks =
    entry.stops.length > 0 ? entry.stops : entry.home ? [entry.home] : [];
  const entryStopsKey = entryMarks.map((stop) => stop.id).join('-');
  useEffect(() => {
    if (!entry.isOpen) return;
    const points = entryMarks.map(
      (stop): LonLat => [Number(stop.longitude), Number(stop.latitude)],
    );
    const framing = fitToPoints(points, {
      maxZoom: isNarrow ? 7 : 5,
      fill: isNarrow ? 0.6 : 0.4,
    });
    if (!framing) return;
    // On a phone the sheet covers the lower map, so the route goes above it.
    const sheet = entryFormRef.current?.offsetParent;
    const open =
      isNarrow && sheet instanceof HTMLElement ? sheet.offsetTop : height;
    const perPx = 180 / Math.PI / scale;
    const lats = points.map((point) => point[1]);
    const tall = (Math.max(...lats) - Math.min(...lats)) / perPx;
    const fitted = Math.min(framing.zoom, (open * 0.6) / Math.max(tall, 1));
    const zoomTo = Math.max(fitted, 1);
    const degrees = ((height - open) / 2 / zoomTo) * perPx;
    handleSearchFrame(
      [framing.center[0], Math.max(framing.center[1] - degrees, -80)],
      zoomTo,
    );
    // The keys stand for the stops and for the sheet's height; resizing the
    // window alone should not move the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    entry.isOpen,
    entryStopsKey,
    entry.isReady,
    entry.question?.key,
    handleSearchFrame,
  ]);

  // On the globe the planet moves up instead, into the space the sheet leaves.
  const [aboveSheet, setAboveSheet] = useState<number | null>(null);
  useEffect(() => {
    const sheet = entryFormRef.current?.offsetParent;
    if (!globeMode || !entry.isOpen || !isNarrow || !(sheet instanceof HTMLElement)) {
      setAboveSheet(null);
      return;
    }
    const observer = new ResizeObserver(() => setAboveSheet(sheet.offsetTop));
    observer.observe(sheet);
    return () => observer.disconnect();
  }, [globeMode, entry.isOpen, isNarrow]);

  const showJourney = (journeyId: number) => {
    const journey = flights.find((f) => f.id === journeyId);
    if (journey) selectJourney(journey);
  };

  /** Edits made from the card stay undoable for as long as it is open. */
  const editFromCard = (change: VisitChange) => {
    if (!openCountry) return;
    const undo = changeCountry(openCountry, change);
    setCountryCard((card) => card && { ...card, undo });
  };

  /* One card for both modes (D8): the flat map renders it in place, the
     globe receives it as a slot. MapCard owns the berth they share. */
  const countryDetailCard = countryCard && openCountry && (
    <CountryDetailCard
      // A fresh card per country, so one's date editor never opens on the next.
      key={openCountry.id}
      countryName={openCountry.name}
      // Alpha-2, which is what the airports table stores; the map's own key
      // is alpha-3, and joining on it matched nothing.
      isoAlpha2={openCountry.isoCode2}
      visit={openCountryVisit}
      journeys={flights}
      onClose={closeCards}
      onChangeType={(visitType) => editFromCard({ visitType })}
      onChangeDate={(visitedAt) => editFromCard({ visitedAt })}
      onUndo={
        countryCard.undo
          ? () => {
              void undoChange(countryCard.undo!);
              // Undoing the tap that marked it undoes the card it opened.
              if (countryCard.undo!.before === null) closeCards();
              else setCountryCard({ ...countryCard, undo: null });
            }
          : undefined
      }
      onRemove={() => {
        closeCards();
        if (openCountryVisit) void removeVisitWithUndo(openCountryVisit);
      }}
      onShowJourney={showJourney}
    />
  );

  const stopDetailCard = openStop && (
    <StopDetailCard
      stops={openStop}
      journeys={flights}
      visitCounts={airportVisitCounts}
      onClose={closeCards}
      onShowJourney={showJourney}
    />
  );

  const selectedJourneyCard = selectedJourney && (
    <SelectedJourneyCard
      journey={selectedJourney}
      onClose={closeCards}
      onShare={() => setShareJourney(selectedJourney)}
    />
  );

  const entrySheet = entry.isOpen && (
    <TripEntrySheet
      entry={entry}
      focusField={canHover}
      formRef={entryFormRef}
      onMoreOptions={onOpenJourneyForm}
    />
  );
  const addFlightButton = !entry.isOpen && !replay.isActive && (
    <AddFlightButton
      yieldOnMobile={Boolean(
        countryCard || openStop || selectedJourney || isPhonePanelOpen,
      )}
      onClick={() => {
        closeCards();
        openEntrySheet();
      }}
    />
  );

  // Portals to body, so it serves the flat map and the globe alike.
  const shareDialog = shareJourney && (
    <LazyBoundary
      fallback={null}
      onError={() => {
        setShareJourney(null);
        showToast('Could not open sharing. Please try again.', {
          tone: 'error',
        });
      }}
    >
      <TripShareDialog
        journey={shareJourney}
        onClose={() => setShareJourney(null)}
      />
    </LazyBoundary>
  );

  if (globeMode) {
    return (
      <>
        {/* The flat map stands in for a globe that will not load. */}
        <LazyBoundary
          onError={() => setGlobeMode(false)}
          fallback={
            <div
              className="w-full h-full flex items-center justify-center bg-globe-sky"
            >
              <ContrailLoader />
            </div>
          }
        >
          <GlobeView
            containerRef={containerRef}
            width={width}
            height={height}
            // A tall keyboard may leave next to nothing; then just stay put.
            coveredFrom={aboveSheet !== null && aboveSheet > 200 ? aboveSheet : null}
            markerScale={markerScale}
            mapSummary={mapSummary}
            countryDisplayMap={
              replay.isActive ? replayCountryDisplayMap : countryDisplayMap
            }
            settings={settings}
            onSettingsChange={setSettings}
            filters={filters}
            onFiltersChange={setFilters}
            filterAirports={filterOptions.airports}
            filterYears={filterOptions.years}
            isControlPanelOpen={isControlPanelOpen}
            onControlPanelOpenChange={setIsControlPanelOpen}
            onGlobeModeChange={handleGlobeModeChange}
            routes={replay.isActive ? replayRoutes : routes}
            maxRouteCount={replay.isActive ? replayMaxRouteCount : maxRouteCount}
            airports={replay.isActive ? replayAirports : airports}
            airportVisitCounts={airportVisitCounts}
            countries={countries}
            countryCentroids={countryCentroids}
            countryBounds={countryBounds}
            onCentroids={handleCentroids}
            replay={replayForUi}
            isCovered={isCovered}
            onCountryClick={handleCountryClick}
            onCountryLongPress={handleCountryLongPress}
            detailCard={
              entrySheet || countryDetailCard || stopDetailCard || undefined
            }
            selectedJourney={entry.draft ?? selectedJourney}
            onSelectRoute={handleSelectRoute}
            onPressStart={handlePointerDownCapture}
            onMapClick={handleContainerClick}
            journeyCard={selectedJourneyCard || undefined}
            onSelectStop={handleSelectStop}
            postcard={postcard}
            audioMuted={muted}
            onToggleAudioMuted={toggleMuted}
            landedIsoCode={landedIsoCode}
            popAirport={popAirport}
            yearChip={yearChip}
            stats={stats}
            homeCenter={openingCenter}
          />
        </LazyBoundary>
        {addFlightButton}
        {shareDialog}
      </>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden"
      style={{ backgroundColor: colors.ocean }}
      onMouseMove={handleMouseMove}
      onPointerDownCapture={handlePointerDownCapture}
      onClickCapture={handleClickCapture}
      onClick={handleContainerClick}
    >
      {/*
        The map as a screen reader meets it.

        role="img" with a summary, rather than a tree of 177 nameless paths.
        Everything the map can do — marking a country, changing its type,
        removing it — is also in the Countries section as a searchable list
        and an editable list, so this is a genuine equivalent rather than a
        shrug. `mapSummary` carries the same counts the legend shows, so the
        two cannot drift.
      */}
      <ComposableMap
        width={width}
        height={height}
        projectionConfig={{
          rotate: [-10, 0, 0],
          scale,
        }}
        role="img"
        aria-label={mapSummary}
        className={`w-full h-full ${replay.isActive || searchGlide ? 'replay-camera' : ''}`}
      >
        <ZoomableGroup
          zoom={effectiveZoom}
          center={effectiveCenter}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          onMoveEnd={handleMoveEnd}
        >
          {/*
            Explicit ocean. Without it the sea shows the white card through,
            so page, sea and unvisited land were three near-identical greys
            and the map had no ground to sit on.
          */}
          <rect
            x={-width * 2}
            y={-height * 2}
            width={width * 5}
            height={height * 5}
            fill={colors.ocean}
            // Clearing is handled once at the container, so open water needs
            // no handler of its own.
            style={{ cursor: selectedJourney ? 'pointer' : 'default' }}
          />

          {/* Countries */}
          <CountriesLayer
            countryDisplayMap={replay.isActive ? replayCountryDisplayMap : countryDisplayMap}
            showVisitColors={settings.showCountries}
            /*
              Withheld during replay, which also switches the layer's hover
              and pressed styles off — a country that lights up under the
              cursor is promising something the guards then refuse.
            */
            onCountryClick={replay.isActive ? undefined : handleCountryClick}
            onCountryHover={canHover ? handleCountryHover : undefined}
            onCentroids={handleCentroids}
            onCountryLongPress={replay.isActive ? undefined : handleCountryLongPress}
            landedIsoCode={landedIsoCode}
            blinkIsoCode={searchBlinkIso ?? entry.celebratedIso}
          />

          {/* Flight Routes */}
          {settings.showFlights && (
            <>
              {/*
                The other routes stay mounted while a journey is selected, at
                a tenth of their opacity. Unmounting them looked cleaner but
                left nothing to click, so switching journeys was impossible —
                a tap where another route sits did nothing, or cleared, and
                the old highlight appeared to be stuck.
              */}
              <FlightRoutes
                routes={replay.isActive ? replayRoutes : routes}
                maxCount={replay.isActive ? replayMaxRouteCount : maxRouteCount}
                hoveredRouteKey={selectedJourney ? null : hoveredRoute?.key || null}
                onHover={selectedJourney ? () => undefined : handleRouteHover}
                onSelect={handleSelectRoute}
                onAmbiguous={handleAmbiguousTap}
                sizeScale={markerScale}
                faded={
                  Boolean(selectedJourney) || replay.isActive || entry.isOpen
                }
              />
              {(replay.current ?? selectedJourney) && (
                <JourneyHighlight
                  journey={replay.current ?? selectedJourney!}
                  /*
                    Per-leg, so the whole chain lands inside the replay step.
                    The plane now flies every leg in one pass, so a three-leg
                    journey at the flat per-leg duration would take three
                    times the step and be cut off twice.
                  */
                  legDurationSeconds={
                    replay.isActive
                      ? journeyFlightSeconds(replay.current ?? selectedJourney!) /
                        Math.max((replay.current ?? selectedJourney!).legs.length, 1)
                      : undefined
                  }
                  sizeScale={markerScale}
                  loop={!replay.isActive}
                  onClear={clearSelection}
                />
              )}
            </>
          )}

          {/* Search ping: blinks thrice at the found airport's exact spot. */}
          {searchPing && (
            <g className="map-ping" pointerEvents="none">
              <ArrivalChip
                key={searchPing.key}
                label={searchPing.label}
                lon={searchPing.lon}
                lat={searchPing.lat}
                showDot
              />
            </g>
          )}

          {/* Airport Markers */}
          {settings.showAirports && settings.showFlights && !entry.isOpen && (
            <AirportMarkers
              airports={replay.isActive ? replayAirports : visibleAirports}
              visitCounts={airportVisitCounts}
              highlightedAirports={highlightedAirports}
              sizeScale={markerScale}
              popIata={replay.isActive ? popAirport?.iata : undefined}
              popKey={popAirport?.key}
              onSelectStop={replay.isActive ? undefined : handleSelectStop}
            />
          )}

          {/* Adding a flight: the route so far, and the places to tap next. */}
          {entry.draft && (
            <JourneyHighlight
              journey={entry.draft}
              legDurationSeconds={3.5}
              sizeScale={markerScale}
            />
          )}
          {entry.isOpen && (
            <TripEntryLayer
              ownAirports={airports}
              stops={entryMarks}
              sizeScale={markerScale}
              wasDragRef={wasDragRef}
              onPick={({ code, airport }) => {
                clickConsumedRef.current = true;
                if (airport) entry.addStop(airport);
                else void entry.addByCode(code);
              }}
              onMiss={(onLand) => {
                if (!onLand) return;
                clickConsumedRef.current = true;
                entry.setNotice('No airport dot there. Zoom in, or type the city');
              }}
            />
          )}

          {/* The postcard, above the arrival city (trip photos). */}
          {replay.isActive && postcard && (
            <PostcardMarker postcard={postcard} />
          )}
        </ZoomableGroup>
      </ComposableMap>

      {/*
        No tap-to-activate scrim any more. It existed because a full-width map
        inside a scrolling document swallowed touch drags and wheel events. The
        shell no longer scrolls, so there is nothing for the map to steal and
        pan/zoom can just work.
      */}

      {/* Layers, filters and legend, floating over the canvas */}
      {/* No scrolling here: the panel caps and scrolls its own content, so the
          header stays pinned instead of scrolling away with it. */}
      {/*
        One column: search on top, filters beneath. Positioning them
        separately put both in the same corner and the search hid the filters
        entirely.

        Both are withheld during replay. Searching flies the camera and
        filtering changes which routes exist, either of which fights the
        replay for control of the same map — and the replay has no way to take
        it back.
      */}
      {/* Year chapter: a beat between journeys when the replay crosses
          into a new year — gives a long history its rhythm. */}
      {replay.isActive && yearChip && (
        <div
          key={yearChip}
          aria-hidden="true"
          className="year-chip absolute top-16 left-1/2 z-40 map-glass rounded-2xl border shadow-xl
            px-6 py-2 font-display text-3xl pointer-events-none"
        >
          {yearChip}
        </div>
      )}

      {/* On a phone, adding a flight has the map to itself. */}
      {!replay.isActive && (isDesktop || !entry.isOpen) && (
        <MapTopControls
          countries={countries}
          countryCentroids={countryCentroids}
          onGo={handleSearchGo}
          settings={settings}
          onSettingsChange={setSettings}
          filters={filters}
          onFiltersChange={setFilters}
          airports={filterOptions.airports}
          years={filterOptions.years}
          isOpen={isControlPanelOpen}
          onOpenChange={setIsControlPanelOpen}
        />
      )}

      {/* On phones the key lives behind the Layers button instead. */}
      {!replay.isActive && isDesktop && (
        <MapLegend showFlights={settings.showFlights} stats={stats} />
      )}

      {/*
        Transport controls appear only while replaying, and take the slot the
        search and filter cards vacate — which is exactly the space they were
        occupying anyway. At the bottom they covered the map on a phone, where
        vertical room is the scarce thing.
      */}
      {replay.isActive && (
        <div className="absolute z-30 top-3 left-3 right-3 md:right-auto md:w-[30rem]">
          <ReplayControl
            replay={replayForUi}
            muted={muted}
            onToggleMuted={toggleMuted}
          />
        </div>
      )}

      <MapZoomControls
        yieldOnMobile={Boolean(
          countryDetailCard ||
            stopDetailCard ||
            selectedJourneyCard ||
            isPhonePanelOpen ||
            entry.isOpen,
        )}
        extraTool={!replay.isActive ? <ReplayControl replay={replayForUi} compact /> : null}
        bottomTool={
          /* The mode toggle lives with the map tools, not the filters (the
             settings-gear lesson), in the bottom-anchored slot that never
             shifts under the finger. Panel keeps its labeled switch. */
          <button
            type="button"
            onClick={() => handleGlobeModeChange(true)}
            aria-label="View as globe"
            title="View as globe"
            /* Globe view is an explore verb - the toggle speaks teal. */
            className="w-11 h-11 flex items-center justify-center map-glass map-glass-hover
              text-secondary-text last:rounded-b-lg focus:outline-none focus-visible:ring-2
              focus-visible:ring-inset focus-visible:ring-secondary-600"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <ellipse cx="12" cy="12" rx="4" ry="9" />
              <path d="M3.6 9h16.8M3.6 15h16.8" />
            </svg>
          </button>
        }
        zoom={zoom}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        /*
          Stepped from the zoom actually on screen, not from the zoom state.
          Until the map has been moved it renders openingZoom and ignores
          zoom entirely, so these buttons wrote to a value nothing was
          reading and appeared to be broken on first use.
        */
        onZoomIn={() => {
          setZoom(Math.min(effectiveZoom * 1.5, MAX_ZOOM));
          setHasMovedMap(true);
        }}
        onZoomOut={() => {
          setZoom(Math.max(effectiveZoom / 1.5, MIN_ZOOM));
          setHasMovedMap(true);
        }}
        // Every path that changes the view sets hasMovedMap, so this is the
        // whole condition: Reset offers to undo a move that happened.
        canReset={hasMovedMap}
        onReset={handleResetView}
      />

      {selectedJourneyCard}
      {entrySheet}
      {addFlightButton}

      {shareDialog}

      {/* Same berth as the journey card — they are never open together. */}
      {countryDetailCard}
      {stopDetailCard}

      {/* Any pointer: overlapping routes are hardest to hit with a finger. */}
      {routeChooser && !replay.isActive && (
        <RouteChooser
          candidates={routeChooser.candidates}
          point={routeChooser.point}
          countryName={
            routeChooser.countryIso
              ? (countryByIsoCode.get(routeChooser.countryIso)?.name ?? null)
              : null
          }
          onPickRoute={(route) => {
            closeRouteChooser();
            handleSelectRoute(route);
          }}
          onPickCountry={() => {
            closeRouteChooser();
            if (routeChooser.countryIso) pickCountry(routeChooser.countryIso);
          }}
          onClose={closeRouteChooser}
        />
      )}

      {/* Hover-only. On touch the route's details are in the card instead. */}
      {canHover && (
        <>
          {/* The hover tooltip yields while the chooser is open - it sat
              exactly on top of the chooser's first row. */}
          {!routeChooser && (
            <RouteTooltip route={hoveredRoute} position={tooltipPosition} />
          )}
          {!hoveredRoute && (
            <CountryTooltip name={hoveredCountry} position={tooltipPosition} />
          )}
        </>
      )}
    </div>
  );
}

export default memo(TravelMap);
