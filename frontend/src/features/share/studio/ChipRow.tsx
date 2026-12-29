interface ChipRowProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** More than this would push the buttons below off the screen. */
const MOST_WRAPPED = 8;

/** A few choices wrap, so none hides past the edge; many become one row to swipe. */
function ChipRow<T extends string>({ label, value, options, onChange }: ChipRowProps<T>) {
  const swipe = options.length > MOST_WRAPPED;
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex gap-2 ${swipe ? 'overflow-x-auto scrollbar-thin p-1 pb-2 -mx-1' : 'flex-wrap'}`}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`flex-shrink-0 min-h-11 px-4 rounded-full border text-sm font-semibold transition-colors
            focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              value === option.value
                ? 'bg-secondary-600 text-white border-secondary-600'
                : 'bg-surface text-ink border-line hover:bg-surface-sunken'
            }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default ChipRow;
