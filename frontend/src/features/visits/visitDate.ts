import type { Visit } from '../../types';

/** Before this, marking a country stamped it with the day it was tapped. */
const STAMPING_ENDED = '2026-12-28';

/**
 * The day someone was in a country, or null when nobody ever said. A visit
 * marked by hand and dated the very day it was created carries the old
 * stamp: it says when the button was pressed, not when the trip was. The
 * stored value is left alone; setting a date on the country card replaces it.
 */
export function visitDay(
  visit: Pick<Visit, 'visitedAt' | 'createdAt' | 'source'> | null | undefined,
): string | null {
  const day = visit?.visitedAt?.slice(0, 10);
  if (!visit || !day) return null;
  const created = visit.createdAt?.slice(0, 10);
  const stamped = visit.source === 'manual' && day === created && created < STAMPING_ENDED;
  return stamped ? null : day;
}
