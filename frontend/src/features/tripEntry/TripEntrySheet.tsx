import { useEffect, useRef } from 'react';
import type { Airport } from '../../types';
import MapCard, { MapCardClose } from '../../components/TravelMap/MapCard';
import Button from '../../components/ui/Button';
import { formatTripDate } from './parseTrip';
import { placeName } from './places';
import type { TripEntry } from './useTripEntry';

const CHIP =
  'min-h-11 px-3 sm:px-3.5 rounded-xl border text-sm font-medium transition-colors ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-600';
const CHIP_OFF = 'border-line-strong bg-surface text-ink hover:bg-surface-sunken';
const CHIP_ON = 'border-secondary-600 bg-secondary-600 text-white';

function Chip({
  isOn,
  className = '',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { isOn?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      className={`${CHIP} ${isOn ? CHIP_ON : CHIP_OFF} ${className}`}
      {...rest}
    />
  );
}

/** "Gatwick (LGW)", or "London, Canada (YXU)" when that is the difference. */
function optionLabel(option: Airport, options: Airport[]): string {
  const city = placeName(option);
  const best = options[0];
  if (option.countryIso !== best.countryIso) {
    return `${city}, ${option.country ?? option.countryIso} (${option.iataCode})`;
  }
  const own = option.name
    .replace(/\b(international|airport)\b/gi, '')
    .replace(city, '')
    .replace(/^[\s–—-]+|[\s–—-]+$/g, '')
    .replace(/\s{2,}/g, ' ');
  return `${own && own.length <= 28 ? own : city} (${option.iataCode})`;
}

interface TripEntrySheetProps {
  entry: TripEntry;
  /** False on a touch screen, where a keyboard would cover the map. */
  focusField: boolean;
  /** Measured by the map, to keep the route clear of the sheet. */
  formRef: React.RefObject<HTMLFormElement>;
  /** The full form: other ways to travel, notes, importing. */
  onMoreOptions?: () => void;
}

/** One line of text, or taps on the map, and the trip it makes. */
function TripEntrySheet({
  entry,
  focusField,
  formRef,
  onMoreOptions,
}: TripEntrySheetProps) {
  const fieldRef = useRef<HTMLInputElement>(null);
  const { close, stops, date, isReady, question, repeats } = entry;

  useEffect(() => {
    if (!focusField) return;
    // After the card has taken the focus for itself.
    const frame = requestAnimationFrame(() => fieldRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [focusField]);

  const thisYear = new Date().getFullYear();
  const years = [thisYear, thisYear - 1, thisYear - 2];
  const isExact = Boolean(date?.month);
  const isAhead =
    date !== null &&
    new Date(date.year, (date.month ?? 1) - 1, date.day ?? 1) > new Date();

  return (
    <MapCard label="Add a flight" subject="trip-entry" onClose={close} className="px-3 py-3">
      <form
        ref={formRef}
        onSubmit={(event) => {
          event.preventDefault();
          void entry.save();
        }}
      >
        <div className="flex items-start justify-between gap-2 mb-1">
          <div className="min-w-0 flex-1">
            {isReady && (
              <p className="font-display text-xl leading-tight break-words">
                {stops.map(placeName).join(' to ')}
              </p>
            )}
            <p
              aria-live="polite"
              className={`text-sm leading-snug ${
                entry.isProblem ? 'text-danger font-medium' : 'map-glass-muted'
              }`}
            >
              {entry.hint}
            </p>
          </div>
          <MapCardClose label="Stop adding a flight" onClose={close} />
        </div>

        <input
          ref={fieldRef}
          type="text"
          value={entry.text}
          onChange={(event) => entry.setText(event.target.value)}
          placeholder="Rome, Aug 2025, return"
          aria-label="Where did you fly?"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          // 16px: anything smaller and iOS zooms the page in on focus.
          className="w-full min-h-12 px-3.5 text-base border border-line-strong rounded-xl bg-surface text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-secondary-600"
        />

        {question && (
          <div
            role="group"
            aria-label={`Which ${question.place.text}?`}
            className="mt-2"
          >
            <p className="text-xs map-glass-muted mb-1.5">
              Which {question.place.text}?
            </p>
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
              {question.answer!.options.slice(0, 6).map((option) => (
                <Chip
                  key={option.id}
                  isOn={question.airport?.id === option.id}
                  className="flex-shrink-0 whitespace-nowrap"
                  onClick={() => entry.choose(question.key, option)}
                >
                  {optionLabel(option, question.answer!.options)}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {isReady ? (
          <>
            <div className="flex gap-1.5 mt-2 overflow-x-auto scrollbar-thin [&>*]:flex-shrink-0">
              {isExact ? (
                <Chip
                  isOn
                  aria-label={`${formatTripDate(date!)}, remove the month`}
                  onClick={() => entry.setDate({ year: date!.year })}
                >
                  {formatTripDate(date!)}
                </Chip>
              ) : (
                <>
                  {(date && !years.includes(date.year)
                    ? [...years, date.year]
                    : years
                  ).map((year) => (
                    <Chip
                      key={year}
                      isOn={date?.year === year}
                      onClick={() =>
                        entry.setDate(date?.year === year ? null : { year })
                      }
                    >
                      {year}
                    </Chip>
                  ))}
                </>
              )}
              {entry.canReturn && (
                <Chip isOn={entry.isReturn} onClick={entry.toggleReturn}>
                  Return
                </Chip>
              )}
              <Chip onClick={entry.undoStop}>Undo</Chip>
            </div>
            {isAhead && (
              <p className="text-xs map-glass-muted mt-2">
                Kept as a plan. It joins your totals once the date has passed.
              </p>
            )}
            <Button
              type="submit"
              fullWidth
              className="mt-2.5 rounded-xl font-semibold"
              disabled={entry.isSaving}
            >
              {entry.isSaving ? 'Adding...' : 'Add flight'}
            </Button>
          </>
        ) : (
          entry.text === '' &&
          repeats.length > 0 && (
            <div className="mt-2.5" role="group" aria-label="Fly it again">
              <p className="text-xs map-glass-muted mb-1.5">Again</p>
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                {repeats.map((trip) => (
                  <Chip
                    key={trip.key}
                    className="flex-shrink-0 whitespace-nowrap"
                    onClick={() => entry.repeat(trip)}
                  >
                    {trip.label}
                    {trip.isReturn ? ' and back' : ''}
                  </Chip>
                ))}
              </div>
            </div>
          )
        )}

        {onMoreOptions && !isReady && (
          <button
            type="button"
            onClick={() => {
              close();
              onMoreOptions();
            }}
            className="mt-1 -mb-1 min-h-11 w-full text-sm font-medium text-secondary-text rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-600"
          >
            More options: train, car, notes, import
          </button>
        )}
      </form>
    </MapCard>
  );
}

export default TripEntrySheet;
