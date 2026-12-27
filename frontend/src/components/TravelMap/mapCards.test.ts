import { describe, expect, it } from 'vitest';
import { countryTapAction } from './useCountryInteraction';
import { shouldDismiss } from './useSwipeDismiss';

describe('countryTapAction', () => {
  it('marks an unmarked country, one after another', () => {
    expect(countryTapAction({ isMarked: false, isReading: false })).toBe('add');
  });

  it('never writes to a marked country', () => {
    expect(countryTapAction({ isMarked: true, isReading: false })).toBe('open');
    expect(countryTapAction({ isMarked: true, isReading: true })).toBe('open');
  });

  it('treats a tap beside a card being read as putting it away', () => {
    expect(countryTapAction({ isMarked: false, isReading: true })).toBe(
      'close',
    );
  });
});

describe('shouldDismiss', () => {
  it.each([
    [80, 1000, true], // far enough, however slowly
    [40, 60, true], // a flick
    [40, 400, false], // a hesitant nudge springs back
    [10, 5, false], // a wobble on a button is still a tap
    [-60, 50, false],
  ])('%ipx in %ims -> %s', (distance, ms, expected) => {
    expect(shouldDismiss(distance, ms)).toBe(expected);
  });
});
