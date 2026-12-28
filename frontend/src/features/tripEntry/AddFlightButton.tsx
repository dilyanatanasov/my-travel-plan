/** The map's own way in: in words. On a phone it sits where a thumb is: left
    on the flat map, in the footer on the globe. Top right on a desktop, clear
    of the legend and the cards. */
function AddFlightButton({
  onClick,
  onGlobe,
  yieldOnMobile,
}: {
  onClick: () => void;
  onGlobe: boolean;
  /** A card is open in the same berth, which on a phone is the whole width. */
  yieldOnMobile: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`absolute z-20 ${
        onGlobe ? 'bottom-4 right-3' : 'bottom-20 left-3'
      } lg:bottom-auto lg:left-auto lg:top-3 lg:right-3 min-h-12 pl-4 pr-5 rounded-full shadow-lg items-center gap-2 bg-[#f6a06b] hover:bg-[#f8b088] text-[#2a1405] text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-secondary-600 ${
        yieldOnMobile ? 'hidden sm:flex' : 'flex'
      }`}
    >
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
      Add flight
    </button>
  );
}

export default AddFlightButton;
