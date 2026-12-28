/** The map's own way in: in words. Bottom left on a phone, where a
    thumb is; top right on a desktop, clear of the legend and the cards. */
function AddFlightButton({
  onClick,
  yieldOnMobile,
}: {
  onClick: () => void;
  /** A card is open in the same berth, which on a phone is the whole width. */
  yieldOnMobile: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`absolute z-20 bottom-20 left-3 lg:bottom-auto lg:left-auto lg:top-3 lg:right-3 min-h-12 pl-4 pr-5 rounded-full shadow-lg items-center gap-2 bg-secondary-600 hover:bg-secondary-700 text-white text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-secondary-600 ${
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
