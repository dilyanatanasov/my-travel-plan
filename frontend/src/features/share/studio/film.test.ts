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
  const inTrips = (size: number, count: number): ShareStory => ({
    ...story([]),
    trips: Array.from({ length: count }, (_, t) => ({
      dateLabel: null,
      legs: Array.from({ length: size }, (_, i) => leg(t * size + i + 1, 100 + t)),
    })),
  });

  it('tells an ordinary year in full, short hops home included', () => {
    const year = inTrips(6, 5);
    expect(featuredLegs(year)).toEqual(year.trips.flatMap((t) => t.legs));
  });

  it.each(['year', 'all'] as const)('never cuts a trip short (%s)', (kind) => {
    const long = { ...inTrips(6, 20), kind };
    const kept = featuredLegs(long);
    expect(kept.length).toBeGreaterThan(0);
    expect(kept.length).toBeLessThanOrEqual(MAX_FILM_LEGS[kind]);
    for (const { legs } of long.trips) {
      expect([0, legs.length]).toContain(legs.filter((l) => kept.includes(l)).length);
    }
    expect(kept.map((l) => l.id)).toEqual(kept.map((l) => l.id).sort((a, b) => a - b));
  });
});

describe('planFilm', () => {
  it.each(['year', 'all'] as const)('stays within the time limit, photos included (%s)', (kind) => {
    const plan = planFilm({ ...story(many), kind }, new Set(many.map((l) => l.id)));
    expect(plan.duration).toBeLessThanOrEqual(MAX_FILM_SECONDS + 0.001);
    expect(plan.legs.every((l) => l.land - l.start > 0.5)).toBe(true);
  });

  it('finds time for photos in a busy year of ordinary flights', () => {
    const near = many.slice(0, 26).map((l) => ({ ...l, to: { ...l.to, lon: 15 } }));
    const plan = planFilm(story(near), new Set(near.map((l) => l.id)));
    expect(plan.legs.filter((l) => l.hasPhoto).length).toBeGreaterThan(5);
    expect(plan.duration).toBeLessThanOrEqual(MAX_FILM_SECONDS + 0.001);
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

  it('names the place visited when only the way home was logged', () => {
    const back = { ...leg(1, 900), from: leg(1, 0).to, to: leg(1, 0).from };
    expect(planFilm(story([back])).legs[0].caption).toEqual({ title: 'Stop 1', detail: 'back to Home' });
    const both = planFilm(story([leg(1, 900), { ...back, id: 2 }]));
    expect(both.legs[1].caption).toEqual({ title: 'Home', detail: 'from Stop 1' });
  });

  it('holds up a poster once per place, before leaving one we never landed in', () => {
    const at = (name: string, iso3: string, lon: number, lat: number) => ({ name, code: null, lon, lat, iso3: asAlpha3(iso3) });
    const [varna, budapest, vienna] = [at('Varna', 'BGR', 27.8, 43.2), at('Budapest', 'HUN', 19.2, 47.4), at('Vienna', 'AUT', 16.5, 48.1)];
    const pairs = [[varna, budapest], [budapest, varna], [varna, budapest], [budapest, varna], [vienna, varna]];
    const year = {
      ...story(pairs.map(([from, to], i) => ({ ...leg(i, 900), from, to }))),
      countries: ['HUN', 'AUT'].map((iso3) => ({ iso3: asAlpha3(iso3), name: iso3, continent: 'Europe' as const })),
      lit: ['BGR', 'HUN', 'AUT'].map(asAlpha3),
    };
    const { legs } = planFilm(year);
    expect(legs.map((l) => l.poster?.place.id ?? null)).toEqual(['HUN', null, null, null, 'AUT']);
    expect(legs[0].poster!.from).toBeGreaterThan(legs[0].land);
    expect(legs[4].poster!.from).toBeLessThan(legs[4].start);
    legs.slice(1).forEach((l, i) => expect(l.begin).toBeCloseTo(legs[i].leave));
  });
});
