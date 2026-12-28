import { createContext, useContext } from 'react';
import { VISIT_TYPE_LABELS } from '../features/visits/visitTypes';
import type { VisitType } from '../types';
import { useTheme, type ResolvedTheme } from '../features/theme/ThemeContext';

/**
 * Colours for things drawn *on the map canvas*, per theme.
 *
 * react-simple-maps takes fills and strokes as JS strings rather than classes,
 * so these cannot live in Tailwind alone. Consume them with `useMapColors()`,
 * which subscribes to the theme — a static import would freeze the map on
 * whichever palette was current at module load.
 *
 * These are separate from the `--color-map-*` CSS variables. Those are the
 * same semantics tuned for *panel* surfaces (a stat tile, a country badge);
 * these are tuned for the map canvas, which is a different background in both
 * themes.
 *
 * In both palettes lightness moves monotonically from the background through
 * the categories — climbing on dark, descending on light. That ordering is
 * what keeps the map readable in greyscale and under red-green colour vision
 * deficiency, and it is the property to preserve if these are ever retuned.
 */
export interface MapPalette {
  ocean: string;
  land: string;
  countryBorder: string;
  /**
   * Border for countries with a visit color. One stroke value cannot read
   * against both dark land and bright terracotta: visited neighbours merged
   * into one blob. Colored countries take a border from the opposite end of
   * the lightness scale.
   */
  visitedBorder: string;
  home: string;
  visited: string;
  transit: string;
  /**
   * "Want to go". The one cool hue in a warm palette — deliberately an
   * outlier, because it is the one state that is not history. Desaturated so
   * it stays quieter than any visited color.
   */
  wishlist: string;
  /** Lived there — deeper than a visit, still history. A muted plum. */
  lived: string;
  route: string;
  /**
   * Trail colors by medium (owner ask, 2026-08-18): flights keep the
   * original terracotta `route`, ground runs gold, water runs blue -
   * with the dotted/wavy signatures, a mixed map sorts itself at a
   * glance. Both derive from the theme: deep enough to read on cream,
   * lifted for the dark ocean.
   */
  routeLand: string;
  routeSea: string;
  routeHighlight: string;
  /**
   * Dark edge under flown routes, for maps where the line crosses both dark
   * sea and pale land. Unset where one colour already reads on both.
   */
  routeCasing?: string;
  /**
   * Outline around the replay aircraft. Was the ocean colour, which on the
   * light map is cream-on-cream — invisible exactly where the dark glyph
   * crosses a dark route and needs separating.
   */
  planeOutline: string;
  selected: string;
  selectedGlow: string;
  airportFill: string;
  airportRing: string;
  /** Text drawn onto the map, e.g. IATA labels. */
  label: string;
}

export interface MapStatePalette {
  home: string;
  visited: string;
  transit: string;
  /** "Want to go" — a dream, not a visit. */
  wishlist: string;
  lived: string;
  land: string;
}

const DARK: MapPalette = {
  ocean: '#1a1817',
  land: '#3a352d',
  // Clearly lighter than land: the first value (#4a443a) was one shade off
  // and adjacent countries merged into a single landmass at a glance.
  countryBorder: '#6e6656',
  visitedBorder: '#1f1b18',
  home: '#ffe1d0',
  visited: '#b2622d',
  transit: '#aebf92',
  wishlist: '#5a7ba6',
  lived: '#a05a7c',
  route: '#f6a06b',
  // Teal, not gold (owner report, 2026-08-18): gold sank into the
  // orange visited fills. Teal is the palette's one cool working hue -
  // complementary to terracotta, so it stands on visited countries.
  routeLand: '#7fb5b0',
  routeSea: '#7fa8d4',
  routeHighlight: '#ffe1d0',
  planeOutline: '#1a1817',
  selected: '#e8836a',
  selectedGlow: '#c8543a',
  airportFill: '#f9f4ed',
  airportRing: '#201e1d',
  label: '#eee7db',
};

const DARK_HOVER: MapStatePalette = {
  home: '#fff2eb',
  visited: '#d67f48',
  transit: '#ccdbb2',
  wishlist: '#6f90bd',
  lived: '#b77192',
  land: '#474238',
};

const DARK_PRESSED: MapStatePalette = {
  home: '#ffffff',
  visited: '#f6a06b',
  transit: '#e1eecc',
  wishlist: '#87a8d4',
  lived: '#d18cb0',
  land: '#544d42',
};

const LIGHT: MapPalette = {
  ocean: '#f5ead8',
  land: '#e3d5bd',
  // A mid-tone line, not the ocean cream: cream-on-land read as a gap
  // between countries rather than a border, and disappeared entirely
  // between visited neighbours.
  countryBorder: '#b8a88c',
  visitedBorder: '#8c491a',
  // Darker than the dark theme's equivalents: these sit on pale land, so they
  // must descend in lightness rather than climb.
  home: '#402310',
  visited: '#f6a06b',
  transit: '#8fa073',
  wishlist: '#7d9bc4',
  lived: '#96536f',
  route: '#8c491a',
  routeLand: '#1f6f6b',
  routeSea: '#3e6f9e',
  routeHighlight: '#402310',
  planeOutline: '#f6a06b',
  selected: '#a82d26',
  selectedGlow: '#d67f48',
  // Inverted from dark: a dark dot with a white ring reads on pale land the
  // way a white dot with a dark ring reads on a dark ocean.
  airportFill: '#8c491a',
  airportRing: '#f9f4ed',
  label: '#201e1d',
};

const LIGHT_HOVER: MapStatePalette = {
  home: '#643312',
  visited: '#d67f48',
  transit: '#728157',
  wishlist: '#5f7da8',
  lived: '#7d4159',
  land: '#dcd3c4',
};

const LIGHT_PRESSED: MapStatePalette = {
  home: '#2a1508',
  visited: '#b2622d',
  transit: '#56633f',
  wishlist: '#46618c',
  lived: '#5e2f43',
  land: '#c0b6a5',
};

/**
 * The globe is one picture in both themes: a teal planet with pale land, the
 * same one the share posters draw. Status hues match the flat light map.
 */
const GLOBE: MapPalette = {
  ...LIGHT,
  ocean: '#17595a',
  land: '#f2e2c6',
  countryBorder: '#cdb893',
  visited: '#ee8048',
  route: '#fff6e6',
  routeCasing: '#1d3b3a',
  routeLand: '#2a7a75',
  routeSea: '#bfe3f2',
  routeHighlight: '#fff6e6',
  planeOutline: '#0f3d3e',
  selected: '#e8552d',
  selectedGlow: '#fff6e6',
  airportFill: '#0f3d3e',
  airportRing: '#fff6e6',
  label: '#fffaf0',
};

const GLOBE_HOVER: MapStatePalette = {
  ...LIGHT_HOVER,
  visited: '#d9682f',
  land: '#e4d0ab',
};

export interface MapColors {
  map: MapPalette;
  hover: MapStatePalette;
  pressed: MapStatePalette;
  /** Every country state with its colour on this map, home first. */
  legend: { type: VisitType; label: string; color: string }[];
}

function toMapColors(
  map: MapPalette,
  hover: MapStatePalette,
  pressed: MapStatePalette,
): MapColors {
  return {
    map,
    hover,
    pressed,
    legend: (
      [
        ['home', map.home],
        ['trip', map.visited],
        ['lived', map.lived],
        ['transit', map.transit],
        ['wishlist', map.wishlist],
      ] as [VisitType, string][]
    ).map(([type, color]) => ({ type, label: VISIT_TYPE_LABELS[type], color })),
  };
}

const BY_THEME: Record<ResolvedTheme, MapColors> = {
  light: toMapColors(LIGHT, LIGHT_HOVER, LIGHT_PRESSED),
  dark: toMapColors(DARK, DARK_HOVER, DARK_PRESSED),
};

export function getMapColors(theme: ResolvedTheme): MapColors {
  return BY_THEME[theme];
}

export const GLOBE_COLORS: MapColors = toMapColors(GLOBE, GLOBE_HOVER, LIGHT_PRESSED);

/** Set around the globe, so every layer drawn on it takes the globe's colours. */
export const MapColorsOverride = createContext<MapColors | null>(null);

/** Map colours for the active theme. Re-renders consumers when it changes. */
export function useMapColors(): MapColors {
  const { resolved } = useTheme();
  const override = useContext(MapColorsOverride);
  return override ?? getMapColors(resolved);
}
