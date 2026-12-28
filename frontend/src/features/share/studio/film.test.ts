import { describe, expect, it } from 'vitest';
import { asAlpha3 } from '../../../types';
import { featuredLegs, MAX_FILM_LEGS, MAX_FILM_SECONDS, planFilm } from './film';
import type { ShareStory, StoryLeg } from './types';

const isoOf = (i: number) => asAlpha3(`X${String(i).padStart(2, '0')}`);
const leg = (id: number, km: number, mode: StoryLeg['mode'] = 'flight'): StoryLeg => ({
  id,
  km,
  mode,
  from: { name: 'Home', code: 'HOM', lon: 0, lat: 0, iso3: isoOf(0) },
  to: { name: `Stop ${id}`, code: 'STO', lon: 170, lat: 10, iso3: isoOf(id % 5) },
});
const story = (legs: StoryLeg[]): ShareStory => ({
  kind: 'year',
  title: 'My 2026',
  period: 'in 2026',
  trips: [{ dateLabel: null, legs }],
  countries: [1, 2, 3, 4].map((i) => ({ iso3: isoOf(i), name: `Country ${i}`, continent: 'Europe' as const })),
  lit: [0, 1, 2, 3, 4].map(isoOf),
  flights: legs.filter((l) => l.mode === 'flight').length,
  km: legs.filter((l) => l.mode === 'flight').reduce((n, l) => n + l.km, 0),
  overlandKm: 0,
});
const many = Array.from({ length: 140 }, (_, i) => leg(i + 1, i + 1));

describe('featuredLegs', () => {
  it('keeps the first landing in every country, in the order they happened', () => {
    const kept = featuredLegs(story(many)).map((l) => l.id);
    expect(kept).toHaveLength(MAX_FILM_LEGS);
    expect(kept.slice(0, 4)).toEqual([1, 2, 3, 4]);
    expect(kept).toEqual([...kept].sort((a, b) => a - b));
  });
});

describe('planFilm', () => {
  it('stays within the time limit, photos included', () => {
    const plan = planFilm(story(many), new Set(many.map((l) => l.id)));
    expect(plan.duration).toBeLessThanOrEqual(MAX_FILM_SECONDS + 0.001);
    expect(plan.legs.some((l) => l.hasPhoto)).toBe(true);
    expect(plan.legs.every((l) => l.land - l.start > 0.5)).toBe(true);
  });

  it('counts every flight, shown or not, and only ever counts up', () => {
    const whole = story(many);
    const { legs, totalKm } = planFilm(whole);
    expect(totalKm).toBe(whole.km);
    expect(legs[legs.length - 1].kmAfter).toBe(whole.km);
    legs.forEach((l, i) => {
      expect(l.kmAfter).toBeGreaterThanOrEqual(l.kmBefore);
      if (i > 0) expect(l.kmBefore).toBe(legs[i - 1].kmAfter);
    });
  });

  it('never adds a train to the kilometres flown', () => {
    expect(planFilm(story([leg(1, 500), leg(2, 300, 'train')])).totalKm).toBe(500);
  });
});
