import type { VisitType } from '../../types';

/** The one set of names for a country's state, wherever it is shown. */
export const VISIT_TYPE_LABELS: Record<VisitType, string> = {
  trip: 'Visited',
  lived: 'Lived',
  transit: 'Transit',
  wishlist: 'Want to go',
  home: 'Home',
};

export const VISIT_TYPES = Object.keys(VISIT_TYPE_LABELS) as VisitType[];
