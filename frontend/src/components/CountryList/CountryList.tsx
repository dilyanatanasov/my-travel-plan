import { visitDay } from '../../features/visits/visitDate';
import type { Visit, VisitType } from '../../types';
import {
  VISIT_TYPES,
  VISIT_TYPE_LABELS,
} from '../../features/visits/visitTypes';
import CountryFlag from '../ui/CountryFlag';
import { countryRowId } from './countryRow';

interface CountryListProps {
  visits: Visit[];
  isLoading: boolean;
  /** Takes the whole visit so the caller can offer undo with its full record. */
  onRemove: (visit: Visit) => void;
  onUpdateVisitType?: (visit: Visit, visitType: VisitType) => void;
}

// Tint and dot carry the map's colour; the words stay in ink. Coloured text
// on its own tint was close to unreadable for Visited and Transit.
const VISIT_TYPE_COLORS: Record<VisitType, { tint: string; dot: string }> = {
  home: { tint: 'bg-map-home/10', dot: 'bg-map-home' },
  trip: { tint: 'bg-map-visited/15', dot: 'bg-map-visited' },
  lived: { tint: 'bg-map-lived/15', dot: 'bg-map-lived' },
  transit: { tint: 'bg-map-transit/20', dot: 'bg-map-transit' },
  wishlist: { tint: 'bg-map-wishlist/15', dot: 'bg-map-wishlist' },
};

function CountryList({
  visits,
  isLoading,
  onRemove,
  onUpdateVisitType,
}: CountryListProps) {
  if (isLoading) {
    return (
      <div>
        <h2 className="font-display text-xl text-ink mb-4">
          Visited Countries
        </h2>
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-12 bg-surface-sunken rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  // Sort visits: home first, then trips, then transit, dreams last
  const sortedVisits = [...visits].sort((a, b) => {
    const order: Record<VisitType, number> = {
      home: 0,
      lived: 1,
      trip: 2,
      transit: 3,
      wishlist: 4,
    };
    const aType = a.visitType || 'trip';
    const bType = b.visitType || 'trip';
    return order[aType] - order[bType];
  });

  return (
    // No card chrome and no inner scroller: this renders inside the section
    // panel, which supplies both. Nesting them produced a card in a card and
    // a scrollbar inside a scrollbar.
    <div>
      <h3 className="font-display text-xl text-ink mb-3">
        Your countries
        <span className="ml-2 font-sans text-sm text-ink-muted">
          ({visits.length})
        </span>
      </h3>

      {visits.length === 0 ? (
        <div className="rounded-2xl bg-globe-sky px-6 py-10 text-[#cfe0d9]">
          <p className="font-display text-3xl leading-tight text-[#fdf3e3]">
            No countries yet
          </p>
          <p className="mt-2">
            Search above, or tap a country on the map.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {sortedVisits.map((visit) => {
            // Default to 'trip' if visitType is undefined (for existing records)
            const visitType: VisitType = visit.visitType || 'trip';
            const colors = VISIT_TYPE_COLORS[visitType];

            return (
              <li
                key={visit.countryId}
                id={countryRowId(visit.countryId)}
                className="py-3 flex items-center justify-between gap-3 hover:bg-surface-sunken"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="min-w-0">
                    <p className="font-medium text-ink truncate">
                      <CountryFlag
                        iso2={visit.country.isoCode2}
                        className="mr-2 align-baseline"
                      />
                      {visit.country.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {/* Visit Type Badge */}
                      <span className="relative inline-flex items-center">
                        <span
                          aria-hidden="true"
                          className={`absolute left-2.5 w-2.5 h-2.5 rounded-full pointer-events-none ${colors.dot}`}
                        />
                        {onUpdateVisitType ? (
                          <select
                            value={visitType}
                            onChange={(e) =>
                              onUpdateVisitType(
                                visit,
                                e.target.value as VisitType
                              )
                            }
                            aria-label={`Visit type for ${visit.country.name}`}
                            className={`select-field min-h-11 text-base sm:text-sm pl-7 rounded-lg font-medium text-ink ${colors.tint} border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500`}
                          >
                            {VISIT_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {VISIT_TYPE_LABELS[type]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`text-xs pl-7 pr-2 py-1 rounded font-medium text-ink ${colors.tint}`}
                          >
                            {VISIT_TYPE_LABELS[visitType]}
                          </span>
                        )}
                      </span>

                      {/* Source badge. Blue, matching flight routes on the map:
                          it means "we learned this from a flight". */}
                      {visit.source === 'flight' && (
                        <span className="text-xs px-2 py-0.5 rounded bg-map-route/10 text-map-route">
                          Flight
                        </span>
                      )}

                      {/* Date */}
                      {visitDay(visit) && (
                        <span className="text-xs text-ink-muted">
                          {new Date(visitDay(visit)!).toLocaleDateString(undefined, {
                            timeZone: 'UTC',
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {/* 44px icon button rather than 20px of text — this is the
                    destructive control and it sits in a dense list. */}
                <button
                  onClick={() => onRemove(visit)}
                  aria-label={`Remove ${visit.country.name}`}
                  title={`Remove ${visit.country.name}`}
                  className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-lg text-ink-subtle hover:text-danger hover:bg-danger-soft transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default CountryList;
