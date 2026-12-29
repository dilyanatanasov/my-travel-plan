import { describe, expect, it } from 'vitest';
import { asAlpha3 } from '../../../types';
import { faceAll, keepInside, lift, uniqueRoutes, type Camera } from './painter';
import { cityOf, placesOf, sceneOf } from './places';
import { CITY_SCENES, COUNTRY_SCENES } from './placeScenes';
import type { ShareStory, StoryLeg, StoryPlace } from './types';

const place = (name: string, lon: number, lat: number, iso3: string): StoryPlace => ({
  name,
  code: name.slice(0, 3).toUpperCase(),
  lon,
  lat,
  iso3: asAlpha3(iso3),
});
const SOFIA = place('Sofia', 23.4, 42.7, 'BGR');
const ROME = place('Rome', 12.2, 41.8, 'ITA');
const TOKYO = place('Tokyo', 140, 35.8, 'JPN');
const YORK = place('New York', -73.8, 40.6, 'USA');
const legs = (...stops: StoryPlace[]): StoryLeg[] =>
  stops.slice(1).map((to, i) => ({ id: i, from: stops[i], to, mode: 'flight', km: 1000 }));

const story: ShareStory = {
  kind: 'year',
  title: 'My 2026',
  period: 'in 2026',
  trips: [{ dateLabel: null, legs: legs(SOFIA, ROME, SOFIA, TOKYO, SOFIA, ROME) }],
  countries: [
    { iso3: asAlpha3('JPN'), name: 'Japan', continent: 'Asia' },
    { iso3: asAlpha3('ITA'), name: 'Italy', continent: 'Europe' },
    { iso3: asAlpha3('AUT'), name: 'Austria', continent: 'Europe' },
  ],
  lit: [],
  flights: 5,
  km: 5000,
  overlandKm: 0,
};

describe('placesOf', () => {
  it('offers drawn places by landings, then regions by countries', () => {
    const places = placesOf(story);
    expect(places.map((p) => p.id)).toEqual(['ITA', 'Rome', 'JPN', 'Tokyo', 'AUT', 'Europe', 'Asia']);
    expect(places.find((p) => p.id === 'Europe')?.countries).toEqual(['Italy', 'Austria']);
  });
  it('never offers a city at home', () => {
    const varna = place('Varna', 27.8, 43.2, 'BGR');
    const home = { ...story, trips: [{ dateLabel: null, legs: legs(varna, ROME, varna) }] };
    expect(placesOf(home).map((p) => p.id)).not.toContain('Varna');
  });
  it('finds a city by where its airport is, and falls back to the country', () => {
    expect(cityOf(place('Bakırköy, Istanbul', 28.75, 41.26, 'TUR'))?.name).toBe('Istanbul');
    expect(cityOf(place('Ankara', 32.99, 40.13, 'TUR'))).toBeUndefined();
    expect(sceneOf(place('Naples', 14.29, 40.88, 'ITA'), story)?.id).toBe('ITA');
    expect(sceneOf(SOFIA, story)).toBeNull();
  });
  it('has one drawing per place, and every city in a drawn country', () => {
    expect(new Set(CITY_SCENES.map((c) => c.name)).size).toBe(CITY_SCENES.length);
    for (const { iso3 } of CITY_SCENES) expect(COUNTRY_SCENES[iso3]).toBeDefined();
  });
  it('offers nothing for a story without countries', () => {
    expect(placesOf({ ...story, countries: [] })).toEqual([]);
  });
});

describe('the camera of a poster', () => {
  const cam: Camera = { x: 540, y: 960, R: 610, lon: 20, lat: 25 };

  it('turns until far apart places are both on this side', () => {
    const turned = faceAll(cam, [YORK, SOFIA, TOKYO]);
    for (const p of [YORK, SOFIA, TOKYO]) expect(lift(turned, p.lon, p.lat).seen).toBe(true);
    expect(faceAll(cam, [SOFIA, ROME])).toEqual(cam);
  });

  it('keeps every visible bit of every route on the paper', () => {
    const box = { left: 48, top: 290, right: 1032, bottom: 1230 };
    const routes = uniqueRoutes(legs(YORK, SOFIA, TOKYO));
    const kept = keepInside(faceAll(cam, [YORK, SOFIA, TOKYO]), routes, box);
    for (const route of routes) {
      for (let i = 0; i <= 24; i++) {
        const q = route.at(i / 24);
        const at = lift(kept, q.lon, q.lat, q.alt);
        if (!at.seen) continue;
        expect(at.x).toBeGreaterThanOrEqual(box.left - 0.01);
        expect(at.x).toBeLessThanOrEqual(box.right + 0.01);
        expect(at.y).toBeGreaterThanOrEqual(box.top - 0.01);
        expect(at.y).toBeLessThanOrEqual(box.bottom + 0.01);
      }
    }
  });
});
