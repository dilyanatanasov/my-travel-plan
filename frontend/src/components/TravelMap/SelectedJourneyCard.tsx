import type { FlightJourney } from '../../types';
import { journeyTitle } from '../../features/poster/tripWords';
import { formatJourneyDate } from '../../utils/journeyDate';
import { legEndpoints } from '../FlightMap/routeUtils';
import MapCard, { MapCardClose } from './MapCard';

interface SelectedJourneyCardProps {
  journey: FlightJourney;
  onClose: () => void;
  /** Opens the trip boarding-pass dialog (trip share, 2026-08-14). */
  onShare?: () => void;
}

/**
 * Names the journey currently animating on the map.
 *
 * Without this the highlight is a pretty animation with no explanation — you
 * can see something is selected but not what, or how to get rid of it.
 */
function SelectedJourneyCard({
  journey,
  onClose,
  onShare,
}: SelectedJourneyCardProps) {
  const legs = [...(journey.legs ?? [])].sort(
    (a, b) => a.legOrder - b.legOrder
  );

  const route = legs.length
    ? [
        legEndpoints(legs[0])?.departure.iataCode,
        ...legs.map((leg) => legEndpoints(leg)?.arrival.iataCode),
      ]
        .filter(Boolean)
        .join(' → ')
    : '';

  const distance = legs.reduce(
    (sum, leg) => sum + (Number(leg.distanceKm) || 0),
    0
  );

  const title = journeyTitle(journey);
  const date = formatJourneyDate(journey);

  return (
    <MapCard
      label="Selected journey"
      role="status"
      subject={journey.id}
      onClose={onClose}
      className="px-3 py-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-xl break-words leading-tight">
            {title || route}
          </p>
          {title && (
            <p className="font-mono text-xs map-glass-muted mt-0.5 break-words">
              {route}
            </p>
          )}
          <p className="text-xs map-glass-muted mt-0.5">
            {date ? `${date} · ` : ''}
            {legs.length} {legs.length === 1 ? 'leg' : 'legs'} ·{' '}
            {Math.round(distance).toLocaleString()} km
          </p>
          {journey.notes && (
            <p className="text-xs map-glass-muted mt-1 line-clamp-2">
              {journey.notes}
            </p>
          )}
        </div>
        {onShare && (
          <button
            type="button"
            onClick={onShare}
            aria-label="Share this trip"
            title="Share this trip"
            className="map-glass-hover flex-shrink-0 w-11 h-11 ml-auto -mt-2 flex items-center justify-center rounded-lg map-glass-muted focus:outline-none focus:ring-2 focus:ring-brand-400"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.684 13.342a3 3 0 100-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684zm0-9.316a3 3 0 105.368-2.684 3 3 0 00-5.368 2.684z"
              />
            </svg>
          </button>
        )}
        <MapCardClose label="Clear selected journey" onClose={onClose} />
      </div>
    </MapCard>
  );
}

export default SelectedJourneyCard;
