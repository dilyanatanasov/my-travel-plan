import { describe, expect, it } from 'vitest';
import type { Airport, Country, FlightJourney, Visit, VisitType } from '../../../types';
import { asAlpha2, asAlpha3 } from '../../../types';
import { buildPeriodStory, buildTripStory, listPeriods, type StoryInput } from './buildStory';

let id = 1;
const countries: Country[] = [
  ['Bulgaria', 'BGR', 'BG'],
  ['Italy', 'ITA', 'IT'],
  ['Germany', 'DEU', 'DE'],
  ['Japan', 'JPN', 'JP'],
  ['Puerto Rico', 'PRI', 'PR'],
].map(([name, a3, a2]) => ({
  id: id++,
  name,
  isoCode: asAlpha3(a3),
  isoCode2: asAlpha2(a2),
  isTerritory: a2 === 'PR',
  createdAt: '',
}));
const country = (a2: string) => countries.find((c) => c.isoCode2 === a2)!;

const airport = (city: string, a2: string, lon: number, lat: number): Airport => ({
  id: id++,
  iataCode: city.slice(0, 3).toUpperCase(),
  icaoCode: null,
  name: `${city} Airport`,
  city,
  country: null,
  countryIso: asAlpha2(a2),
  latitude: lat,
  longitude: lon,
  createdAt: '',
});
const SOF = airport('Sofia', 'BG', 23.4, 42.7);
const FCO = airport('Rome', 'IT', 12.2, 41.8);
const MUC = airport('Munich', 'DE', 11.8, 48.4);
const NRT = airport('Tokyo', 'JP', 140.4, 35.8);

const trip = (
  stops: Airport[],
  date: string | null,
  extra: Partial<FlightJourney> = {},
): FlightJourney => ({
  id: id++,
  journeyDate: date,
  datePrecision: 'day',
  isRoundTrip: false,
  notes: null,
  sortIndex: 0,
  createdAt: '',
  updatedAt: '',
  legs: stops.slice(1).map((to, i) => ({
    id: id++,
    legOrder: i + 1,
    travelMode: 'flight',
    departureAirport: stops[i],
    arrivalAirport: to,
    distanceKm: 1000,
  })),
  ...extra,
});
const visit = (a2: string, visitType: VisitType, visitedAt: string | null = null): Visit => ({
  id: id++,
  countryId: country(a2).id,
  country: country(a2),
  visitedAt,
  notes: null,
  visitType,
  source: 'manual',
  flightJourneyId: null,
  createdAt: '',
  updatedAt: '',
});

const input: StoryInput = {
  countries,
  homeIso2: 'BG',
  today: '2026-12-28',
  journeys: [
    trip([SOF, MUC, NRT], '2026-04-02'),
    trip([SOF, FCO], '2025-08-01', { datePrecision: 'month' }),
    trip([SOF, FCO], '2027-02-01'),
  ],
  visits: [
    visit('BG', 'home'),
    visit('IT', 'trip'),
    visit('JP', 'trip'),
    visit('DE', 'transit'),
    visit('PR', 'trip', '2026-06-01'),
  ],
};

describe('listPeriods', () => {
  it('lists past years newest first, then all time', () => {
    expect(listPeriods(input).map((p) => p.key)).toEqual(['2026', '2025', 'all']);
  });
});

describe('buildPeriodStory', () => {
  it('leaves home, transit and territories out of a year', () => {
    const story = buildPeriodStory(input, '2026');
    expect(story.title).toBe('My 2026');
    expect(story.countries.map((c) => c.name)).toEqual(['Japan']);
    expect(story.lit).toEqual(['JPN', 'BGR']);
    expect(story).toMatchObject({ flights: 2, km: 2000, overlandKm: 0 });
  });

  it('never takes the day a country was tapped for the year of a visit', () => {
    const tapped = { ...visit('IT', 'trip', '2026-08-18'), createdAt: '2026-08-18T10:00:00.000Z' };
    const story = buildPeriodStory({ ...input, visits: [...input.visits, tapped] }, '2026');
    expect(story.countries.map((c) => c.name)).toEqual(['Japan']);
  });

  it('names the city people mean, not the suburb of the runway', () => {
    const ist = { ...airport('Arnavutköy, Istanbul', 'BG', 28.7, 41.3), iataCode: 'IST' };
    const story = buildPeriodStory({ ...input, journeys: [trip([SOF, ist], '2026-04-02')] }, '2026');
    expect(story.trips[0].legs[0].to.name).toBe('Istanbul');
  });

  it('counts all time the way the map does and never counts a planned trip', () => {
    const story = buildPeriodStory(input, 'all');
    expect(story.countries.map((c) => c.name)).toEqual(['Bulgaria', 'Italy', 'Japan']);
    expect(story.flights).toBe(3);
  });

  it('keeps overland kilometres apart from flown ones', () => {
    const rail = trip([SOF, FCO], '2026-05-01');
    rail.legs[0].travelMode = 'train';
    const story = buildPeriodStory({ ...input, journeys: [rail] }, '2026');
    expect(story).toMatchObject({ flights: 0, km: 0, overlandKm: 1000 });
  });

  it('shows dates only as exactly as they were given', () => {
    expect(buildPeriodStory(input, '2026').trips[0].dateLabel).toBe('2 Apr');
    expect(buildPeriodStory(input, '2025').trips[0].dateLabel).toBe('Aug');
  });

  it('works for someone who never logged a journey', () => {
    const story = buildPeriodStory({ ...input, journeys: [] }, 'all');
    expect(story).toMatchObject({ flights: 0, km: 0, trips: [] });
    expect(story.countries).toHaveLength(3);
  });
});

describe('buildTripStory', () => {
  it('is named after the farthest stop, legs in travel order', () => {
    const journey = trip([SOF, MUC, NRT, SOF], '2027-04-02');
    journey.legs.reverse();
    const story = buildTripStory(journey, countries, 'BG');
    expect(story.title).toBe('Tokyo');
    expect(story.trips[0].legs.map((l) => l.to.name)).toEqual(['Munich', 'Tokyo', 'Sofia']);
    expect(story.countries.map((c) => c.name)).toEqual(['Germany', 'Japan']);
  });

  it('is named after its last stop when it does not come back', () => {
    const story = buildTripStory(trip([SOF, NRT, MUC], '2027-04-02'), countries, 'BG');
    expect(story.title).toBe('Tokyo');
    const oneWay = buildTripStory(trip([MUC, FCO, SOF], '2027-04-02'), countries, 'BG');
    expect(oneWay.title).toBe('Sofia');
  });
});
