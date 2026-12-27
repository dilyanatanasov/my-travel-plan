import { useCallback } from 'react';
import type { Country, Visit } from '../../types';
import type { VisitUndo } from '../../features/visits/visitWrites';

/**
 * The country card that is open, and how it got there.
 *
 * `marking` is set when a tap has just added the country. Someone marking
 * places taps the next one straight away; someone reading a card taps the
 * map to put it away. The same tap means different things to them.
 */
export interface OpenCountryCard {
  isoCode: string;
  marking: boolean;
  /** The last edit made from this card, while it can still be taken back. */
  undo: VisitUndo | null;
}

export type CountryTap = 'add' | 'open' | 'close';

export function countryTapAction(tap: {
  isMarked: boolean;
  /** Any card is open that was not opened by marking a country. */
  isReading: boolean;
}): CountryTap {
  // Only an unmarked country is ever written to, and never by a tap that
  // was most likely meant to dismiss what is open.
  if (tap.isMarked) return 'open';
  return tap.isReading ? 'close' : 'add';
}

/**
 * What tapping and holding a country does (owner decision, 2026-12-27).
 *
 * The first tap marks it Visited and opens its card, where every other state
 * is one tap away. A tap on a marked country opens the card. Holding always
 * just looks. This replaced a tap cycle, where correcting one tap too many
 * meant going all the way round.
 */
export function useCountryInteraction(options: {
  countryByIsoCode: Map<string, Country>;
  visitByCountryId: Map<number, Visit>;
  /** Marks a country Visited and returns how to take that back. */
  onAdd: (country: Country) => VisitUndo;
  /** A highlighted journey or the replay owns the map: taps edit nothing. */
  isBlocked: boolean;
  isReading: boolean;
  /** True when the click that is landing was actually the end of a drag. */
  wasDragRef: React.RefObject<boolean>;
  /** Set when a handler acted, so the container does not also clear. */
  clickConsumedRef: React.MutableRefObject<boolean>;
  onOpenCard: (card: OpenCountryCard) => void;
  onCloseCards: () => void;
}): {
  handleCountryClick: (isoCode: string) => void;
  handleCountryLongPress: (isoCode: string) => void;
  /** Chosen by name rather than by aim, so none of the guards apply. */
  pickCountry: (isoCode: string) => void;
} {
  const {
    countryByIsoCode,
    visitByCountryId,
    onAdd,
    isBlocked,
    isReading,
    wasDragRef,
    clickConsumedRef,
    onOpenCard,
    onCloseCards,
  } = options;

  const act = useCallback(
    (isoCode: string, reading: boolean) => {
      const country = countryByIsoCode.get(isoCode);
      if (!country) return;
      clickConsumedRef.current = true;
      const action = countryTapAction({
        isMarked: visitByCountryId.has(country.id),
        isReading: reading,
      });
      if (action === 'close') onCloseCards();
      else if (action === 'open')
        onOpenCard({ isoCode, marking: false, undo: null });
      else onOpenCard({ isoCode, marking: true, undo: onAdd(country) });
    },
    [
      countryByIsoCode,
      visitByCountryId,
      onAdd,
      clickConsumedRef,
      onOpenCard,
      onCloseCards,
    ],
  );

  const handleCountryClick = useCallback(
    (isoCode: string) => {
      // A pan ends with a click on whatever is under the finger.
      if (wasDragRef.current || isBlocked) return;
      act(isoCode, isReading);
    },
    [act, isBlocked, isReading, wasDragRef],
  );

  const pickCountry = useCallback(
    (isoCode: string) => act(isoCode, false),
    [act],
  );

  const handleCountryLongPress = useCallback(
    (isoCode: string) => {
      if (isBlocked || !countryByIsoCode.has(isoCode)) return;
      clickConsumedRef.current = true;
      onOpenCard({ isoCode, marking: false, undo: null });
    },
    [countryByIsoCode, isBlocked, clickConsumedRef, onOpenCard],
  );

  return { handleCountryClick, handleCountryLongPress, pickCountry };
}
