import { VISIT_TYPE_LABELS } from '../features/visits/visitTypes';
import type { VisitType } from '../types';

/**
 * Colours for things drawn *on the map canvas*, the same in both themes.
 *
 * react-simple-maps takes fills and strokes as JS strings rather than classes,
 * so these cannot live in Tailwind alone. They are separate from the
 * `--color-map-*` CSS variables: those are the same states tuned for *panel*
 * surfaces (a stat tile, a country badge), which do follow the theme.
 *
 * Lightness falls from land through visited to home, which keeps the map
 * readable in greyscale and under red-green colour vision deficiency. Keep
 * that order if these are ever retuned.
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

/**
 * One picture in both themes, on the flat map and the globe alike: a teal
 * planet with pale land, the same one the share posters draw.
 */
const PLANET: MapPalette = {
  ocean: '#17595a',
  land: '#f2e2c6',
  // A mid-tone line: paler, it read as a gap between countries.
  countryBorder: '#cdb893',
  visitedBorder: '#8c491a',
  home: '#402310',
  visited: '#ee8048',
  transit: '#8fa073',
  wishlist: '#7d9bc4',
  lived: '#96536f',
  route: '#fff6e6',
  routeCasing: '#1d3b3a',
  routeLand: '#2a7a75',
  routeSea: '#bfe3f2',
  // Yellow for the part already travelled: it reads on sea, land and orange.
  routeHighlight: '#ffd23f',
  planeOutline: '#0f3d3e',
  selected: '#fff6e6',
  selectedGlow: '#0f3d3e',
  airportFill: '#0f3d3e',
  airportRing: '#fff6e6',
  label: '#fffaf0',
};

const PLANET_HOVER: MapStatePalette = {
  home: '#643312',
  visited: '#d9682f',
  transit: '#728157',
  wishlist: '#5f7da8',
  lived: '#7d4159',
  land: '#e4d0ab',
};

const PLANET_PRESSED: MapStatePalette = {
  home: '#2a1508',
  visited: '#b2622d',
  transit: '#56633f',
  wishlist: '#46618c',
  lived: '#5e2f43',
  land: '#c0b6a5',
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

const MAP_COLORS: MapColors = toMapColors(PLANET, PLANET_HOVER, PLANET_PRESSED);

/** The colours everything on a map is drawn with. */
export function useMapColors(): MapColors {
  return MAP_COLORS;
}
