import { lazyPart } from './lib/lazyPart';

/**
 * The parts of the map screen that are not on it when it opens. Each is its
 * own chunk; the page fetches them all once the map has settled.
 */
export const OverviewPanel = lazyPart(
  () => import('./components/AppShell/OverviewPanel'),
);
export const CountriesPanel = lazyPart(
  () => import('./components/AppShell/CountriesPanel'),
);
export const JourneysPanel = lazyPart(
  () => import('./components/AppShell/JourneysPanel'),
);
export const FlightStats = lazyPart(
  () => import('./components/FlightStats/FlightStats'),
);
export const PlayPanel = lazyPart(
  () => import('./components/AppShell/PlayPanel'),
);
export const SharePanel = lazyPart(
  () => import('./features/share/SharePanel'),
);
export const TripShareDialog = lazyPart(
  () => import('./features/share/TripShareDialog'),
);
export const GlobeView = lazyPart(
  () => import('./components/TravelMap/GlobeView'),
);

export const MAP_SCREEN_PARTS = [
  OverviewPanel,
  CountriesPanel,
  JourneysPanel,
  FlightStats,
  PlayPanel,
  SharePanel,
  TripShareDialog,
  GlobeView,
];
