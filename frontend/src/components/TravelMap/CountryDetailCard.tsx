import { visitDay } from '../../features/visits/visitDate';
import { useMemo, useState } from 'react';
import type { Alpha2, FlightJourney, Visit, VisitType } from '../../types';
import { journeyRouteLabel, legEndpoints } from '../FlightMap/routeUtils';
import { VISIT_TYPES, VISIT_TYPE_LABELS } from '../../features/visits/visitTypes';
import { useMapColors } from '../../theme/mapColors';
import CountryFlag from '../ui/CountryFlag';
import MapCard, { MapCardClose } from './MapCard';

interface CountryDetailCardProps {
  countryName: string;
  /**
   * Alpha-2, because that is what airports store.
   *
   * The map keys countries by alpha-3 (from the TopoJSON's numeric ids) while
   * the airports table holds alpha-2 - "BGR" against "BG" silently matched
   * nothing, so a country with flights showed neither its airports nor its
   * journeys.
   */
  isoAlpha2: Alpha2 | null;
  visit: Visit | null;
  journeys: FlightJourney[];
  onClose: () => void;
  onChangeType: (type: VisitType) => void;
  /** YYYY-MM-DD, or null to clear it. */
  onChangeDate: (date: string | null) => void;
  onRemove: () => void;
  /** Takes back the last edit made here; absent when there is none. */
  onUndo?: () => void;
  /** Fly the map to a journey, as the Overview cards do. */
  onShowJourney: (journeyId: number) => void;
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    // Stored as plain dates, which parse as UTC midnight: read anywhere
    // west of Greenwich they would show the day before.
    timeZone: 'UTC',
  });
}

/** Sets or clears the date; saved as soon as a whole date is there. */
function DateEditor({
  value,
  countryName,
  onChange,
  onDone,
}: {
  value: string | null;
  countryName: string;
  onChange: (date: string | null) => void;
  onDone: () => void;
}) {
  const [draft, setDraft] = useState(value ?? '');
  const buttonClass =
    'map-glass-hover min-h-11 px-3 rounded-lg text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400';

  return (
    <div className="flex items-center gap-1 mt-2">
      <input
        type="date"
        autoFocus
        aria-label={`When you were in ${countryName}`}
        value={draft}
        min="1900-01-01"
        max={new Date().toISOString().slice(0, 10)}
        onChange={(event) => {
          setDraft(event.target.value);
          // A year being typed passes through 0002 and 0020 on its way.
          if (event.target.validity.valid && event.target.value) {
            onChange(event.target.value);
          }
        }}
        className="map-glass-field flex-1 min-w-0 min-h-11 px-2 rounded-lg border text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange(null);
            onDone();
          }}
          className={buttonClass}
        >
          Clear
        </button>
      )}
      <button type="button" onClick={onDone} className={buttonClass}>
        Done
      </button>
    </div>
  );
}

/** Route chain, e.g. SOF → AMS → KEF. */
function routeLabel(journey: FlightJourney): string {
  return journeyRouteLabel(journey) || '-';
}

/**
 * What you did in one country, and every state it can be in.
 *
 * Opened by the tap that marks a country and by any tap after that, so a
 * mistake is one tap from being right. Everything shown is derived from data
 * already held: no endpoint of its own.
 */
function CountryDetailCard({
  countryName,
  isoAlpha2,
  visit,
  journeys,
  onClose,
  onChangeType,
  onChangeDate,
  onRemove,
  onUndo,
  onShowJourney,
}: CountryDetailCardProps) {
  const { legend } = useMapColors();
  const { touchingJourneys, airports, firstSeen, lastSeen } = useMemo(() => {
    const touching = isoAlpha2
      ? journeys.filter((journey) =>
          journey.legs.some((leg) => {
            const endpoints = legEndpoints(leg);
            return (
              endpoints &&
              (endpoints.departure.countryIso === isoAlpha2 ||
                endpoints.arrival.countryIso === isoAlpha2)
            );
          }),
        )
      : [];

    const airportSet = new Map<string, string>();
    for (const journey of touching) {
      for (const leg of journey.legs) {
        const endpoints = legEndpoints(leg);
        if (!endpoints) continue;
        for (const airport of [endpoints.departure, endpoints.arrival]) {
          if (airport.countryIso === isoAlpha2) {
            airportSet.set(airport.iataCode, airport.city || airport.name);
          }
        }
      }
    }

    // Dates come from flights and from the visit itself, whichever exist.
    const dates: number[] = [];
    for (const journey of touching) {
      if (journey.journeyDate) {
        const time = new Date(journey.journeyDate).getTime();
        if (!Number.isNaN(time)) dates.push(time);
      }
    }
    const day = visitDay(visit);
    if (day) {
      const time = new Date(day).getTime();
      if (!Number.isNaN(time)) dates.push(time);
    }
    dates.sort((a, b) => a - b);

    return {
      touchingJourneys: [...touching].sort((a, b) =>
        (b.journeyDate ?? '').localeCompare(a.journeyDate ?? ''),
      ),
      airports: [...airportSet.entries()],
      firstSeen: dates.length ? new Date(dates[0]).toISOString() : null,
      lastSeen: dates.length > 1 ? new Date(dates[dates.length - 1]).toISOString() : null,
    };
  }, [journeys, isoAlpha2, visit]);

  /*
    Null when the country is not on the map yet: long-press stopped
    auto-adding (owner feedback, 2026-08-17) - the card opens unselected
    and the pick itself creates the visit. Showing "Visited" as active for
    a country that was never added would be a lie with a button.
  */
  const currentType: VisitType | null = visit?.visitType ?? null;

  /*
    "When?" is optional, so it is a small link until someone wants it, and
    nothing is assumed: a country used to be stamped with the day it was
    tapped, which filled people's history with trips they never took. Dates
    that come from journeys are changed on the journey.
  */
  const [isDating, setIsDating] = useState(false);
  const ownDate = visitDay(visit);
  const takesDate =
    visit !== null &&
    currentType !== 'wishlist' &&
    (ownDate !== null || firstSeen === null);
  const dateText =
    firstSeen &&
    (lastSeen
      ? `${formatDate(firstSeen)} – ${formatDate(lastSeen)}`
      : formatDate(firstSeen));

  return (
    <MapCard
      label={`${countryName} details`}
      subject={countryName}
      onClose={onClose}
      className="p-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display font-normal text-xl leading-tight truncate">
            <CountryFlag iso2={isoAlpha2} className="mr-2 align-baseline" />
            {countryName}
          </h3>
          {takesDate ? (
            <button
              type="button"
              onClick={() => setIsDating((open) => !open)}
              aria-expanded={isDating}
              className="map-glass-hover min-h-11 px-2 -mx-2 -mt-1 -mb-2 rounded-lg text-sm font-medium text-brand-text focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              {dateText ?? 'When?'}
            </button>
          ) : (
            (dateText || !visit) && (
              <p className="text-xs map-glass-muted mt-0.5">
                {dateText ?? 'Not on your map yet - pick how you know it'}
              </p>
            )
          )}
        </div>
        <div className="flex flex-shrink-0">
          {onUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="map-glass-hover min-h-11 -mt-2 px-3 rounded-lg text-sm font-semibold underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              Undo
            </button>
          )}
          <MapCardClose label={`Close ${countryName}`} onClose={onClose} />
        </div>
      </div>

      {takesDate && isDating && (
        <DateEditor
          value={ownDate}
          countryName={countryName}
          onChange={onChangeDate}
          onDone={() => setIsDating(false)}
        />
      )}

      {/* Two short rows, with Remove in the last cell: the card has to leave
          the map in view for the next country to be tapped. */}
      <div
        role="radiogroup"
        aria-label={`How you visited ${countryName}`}
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-ink/5 mt-2"
      >
        {VISIT_TYPES.map((type) => {
          const isActive = currentType === type;
          const color = legend.find((entry) => entry.type === type)?.color;
          return (
            <button
              key={type}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => {
                if (!isActive) onChangeType(type);
              }}
              // The state's own colour, so the picker doubles as the map key.
              style={isActive ? { borderColor: color } : undefined}
              className={`min-h-11 px-1 flex items-center justify-center gap-1.5 rounded-lg border-2 text-sm whitespace-nowrap transition-colors
                focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                isActive
                  ? 'bg-surface font-semibold shadow-sm'
                  : 'border-transparent font-medium map-glass-hover'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: color }}
              />
              {VISIT_TYPE_LABELS[type]}
            </button>
          );
        })}
        {/* Nothing to remove until something was added. */}
        {visit && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${countryName}`}
            className="min-h-11 px-1 rounded-lg text-sm font-medium text-danger hover:bg-danger-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            Remove
          </button>
        )}
      </div>

      {airports.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide map-glass-muted">
            Airports
          </p>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {airports.map(([iata, city]) => (
              <span
                key={iata}
                className="inline-flex items-baseline gap-1 px-2 py-1 rounded-lg bg-ink/5 text-xs"
              >
                <span className="font-mono font-bold">{iata}</span>
                <span className="map-glass-muted truncate max-w-[7rem]">{city}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {touchingJourneys.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide map-glass-muted">
            {touchingJourneys.length}{' '}
            {touchingJourneys.length === 1 ? 'journey' : 'journeys'} through here
          </p>
          {/* Scrolls instead of capping (owner, 2026-08-18): every journey
              is reachable, and the fixed box keeps the actions on screen. */}
          <ul className="mt-1.5 space-y-1 max-h-36 overflow-y-auto overscroll-contain pr-1">
            {touchingJourneys.map((journey) => (
              <li key={journey.id}>
                <button
                  type="button"
                  onClick={() => onShowJourney(journey.id)}
                  className="map-glass-hover w-full text-left px-2 py-1.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                >
                  <span className="font-mono font-bold text-xs">
                    {routeLabel(journey)}
                  </span>
                  <span className="block text-[11px] map-glass-muted">
                    {formatDate(journey.journeyDate) ?? 'No date'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {visit?.notes && (
        <p className="text-xs mt-3 leading-relaxed">{visit.notes}</p>
      )}
    </MapCard>
  );
}

export default CountryDetailCard;
