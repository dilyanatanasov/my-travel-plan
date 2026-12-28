import { describe, expect, it } from 'vitest';
import type { StoryLeg } from '../share/studio/types';
import { relativeDay, tripTitle } from './tripWords';

const spot = (name: string, lon: number) => ({ name, code: null, lon, lat: 0, iso3: null });
const chain = (...names: string[]) => {
  const at = (name: string) => spot(name, name.charCodeAt(0) + name.length);
  return names.slice(1).map(
    (name, i): StoryLeg => ({ id: i, from: at(names[i]), to: at(name), mode: 'flight', km: 1 }),
  );
};

describe('tripTitle', () => {
  it('names where a trip went, not where it began', () => {
    expect(tripTitle(chain('Sofia', 'Rome', 'Barcelona', 'Sofia'))).toBe('Rome and Barcelona');
    expect(tripTitle(chain('Sofia', 'Tokyo'))).toBe('Tokyo');
  });
  it('counts the rest of a long one', () => {
    expect(tripTitle(chain('Sofia', 'Rome', 'Nice', 'Paris', 'Lisbon', 'Sofia'))).toBe(
      'Rome, Nice and 2 more',
    );
  });
  it('survives a journey without legs', () => expect(tripTitle([])).toBe(''));
});

describe('relativeDay', () => {
  it('reads as words', () => {
    expect(relativeDay(0, true)).toBe('today');
    expect(relativeDay(1, false)).toBe('yesterday');
    expect(relativeDay(12, true)).toBe('in 12 days');
    expect(relativeDay(495, false)).toBe('17 months ago');
    expect(relativeDay(900, false)).toBe('2 years ago');
  });
});
