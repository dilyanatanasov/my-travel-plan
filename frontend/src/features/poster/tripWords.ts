import { placeKey } from '../share/studio/painter';
import type { StoryLeg } from '../share/studio/types';

/** "Rome and Barcelona": where a trip went, without where it began. */
export function tripTitle(legs: StoryLeg[]): string {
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
