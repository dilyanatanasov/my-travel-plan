interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}

/** Two or three choices side by side, in the app's teal. */
function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className = '',
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex gap-1 p-1 rounded-xl bg-surface-sunken ${className}`}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`flex-1 min-h-11 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors
            focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              value === option.value
                ? 'bg-secondary-600 text-white'
                : 'text-ink-muted hover:text-ink'
            }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default Segmented;
