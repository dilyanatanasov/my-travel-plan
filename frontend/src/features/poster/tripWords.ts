import { legEndpoints } from '../../components/FlightMap/routeUtils';
import type { FlightJourney } from '../../types';
import type { StoryLeg, StoryPlace } from '../share/studio/types';
import { placeName } from '../tripEntry/places';

type Stop = Pick<StoryPlace, 'name' | 'lon' | 'lat'>;

const placeKey = (stop: Stop) => `${stop.lon.toFixed(2)},${stop.lat.toFixed(2)}`;

/** "Rome and Barcelona": where a trip went, without where it began. */
export function tripTitle(legs: (Pick<StoryLeg, 'id'> & { from: Stop; to: Stop })[]): string {
  if (legs.length === 0) return '';
  const start = placeKey(legs[0].from);
  const names = [
    ...new Set(legs.filter((leg) => placeKey(leg.to) !== start).map((leg) => leg.to.name)),
  ];
  if (names.length === 0) return legs[0].to.name;
  if (names.length <= 2) return names.join(' and ');
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]}`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`;
}

/** The same words for a saved journey; empty when it has no usable stops. */
export function journeyTitle(journey: FlightJourney): string {
  const legs = [...(journey.legs ?? [])]
    .sort((a, b) => a.legOrder - b.legOrder)
    .flatMap((leg) => {
      const ends = legEndpoints(leg);
      if (!ends) return [];
      const stop = (end: typeof ends.departure): Stop => ({
        name: placeName(end),
        lon: Number(end.longitude),
        lat: Number(end.latitude),
      });
      return [{ id: leg.id, from: stop(ends.departure), to: stop(ends.arrival) }];
    });
  return tripTitle(legs);
}

/** "17 months ago", "in 3 days"; written to follow a comma. */
export function relativeDay(days: number, isUpcoming: boolean): string {
  if (days === 0) return 'today';
  if (days === 1) return isUpcoming ? 'tomorrow' : 'yesterday';
  const months = Math.round(days / 30);
  const span =
    days < 30
      ? `${days} days`
      : months < 24
        ? `${months} month${months === 1 ? '' : 's'}`
        : `${Math.round(days / 365)} years`;
  return isUpcoming ? `in ${span}` : `${span} ago`;
}
