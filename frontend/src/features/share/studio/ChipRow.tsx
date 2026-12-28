interface ChipRowProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Any number of choices; they wrap, so none hides past the edge. */
function ChipRow<T extends string>({ label, value, options, onChange }: ChipRowProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 px-4 rounded-full border text-sm font-semibold transition-colors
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
