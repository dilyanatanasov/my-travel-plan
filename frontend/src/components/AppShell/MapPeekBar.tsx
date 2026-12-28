interface MapPeekBarProps {
  countriesVisited: number;
  worldPercent: number;
  /** All trips, whatever they rode - flights, trains, ferries. */
  journeys: number;
  /** Kilometres by land & sea - 0 hides the stat. */
  overlandKm: number;
  onOpenOverview: () => void;
}

/**
 * The headline numbers at the bottom of the map on phones, part of the sea and
 * the sky rather than a bar on top of them, with Add flight beside it.
 *
 * A whole world at every longitude is 2:1, and a portrait phone canvas is not,
 * so fitting the map horizontally always leaves vertical room. Rather than
 * leave that as empty ocean, it carries the headline numbers — which also
 * means the most common question ("how many countries?") is answered without
 * opening anything.
 */
function MapPeekBar({
  countriesVisited,
  worldPercent,
  journeys,
  overlandKm,
  onOpenOverview,
}: MapPeekBarProps) {
  return (
    <button
      type="button"
      onClick={onOpenOverview}
      className="lg:hidden absolute inset-x-0 bottom-0 z-10 pt-10 pb-3 pl-5 pr-40 text-left
        bg-gradient-to-t from-[#08262a] via-[#08262a]/90 to-transparent text-[#fdf3e3]
        focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ffd23f]"
    >
      <span className="block font-display text-[1.75rem] leading-none whitespace-nowrap">
        {countriesVisited} {countriesVisited === 1 ? 'country' : 'countries'}
      </span>
      <span className="block text-sm leading-5 mt-1 text-[#cfe0d9]">
        {worldPercent}% of the world
        {journeys > 0 && `, ${journeys} ${journeys === 1 ? 'journey' : 'journeys'}`}
        {overlandKm > 0 &&
          `, ${Math.round(overlandKm).toLocaleString()} km by land and sea`}
      </span>
      <span className="sr-only">Open overview</span>
    </button>
  );
}

export default MapPeekBar;
