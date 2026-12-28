import { describe, expect, it } from 'vitest';
import type { Airport, FlightJourney } from '../../types';
import { asAlpha2 } from '../../types';
import {
  familiarFirst,
  flownChain,
  homeAirport,
  knownCodes,
  majorCodeNear,
  placeName,
  rankMatches,
  repeatTrips,
} from './places';

let id = 1;
const airport = (
  iataCode: string,
  city: string,
  countryIso: string,
  name = `${city} Airport`,
  country = '',
): Airport => ({
  id: id++,
  iataCode,
  icaoCode: null,
  name,
  city,
  country,
  countryIso: asAlpha2(countryIso),
  latitude: 0,
  longitude: 0,
  createdAt: '',
});

const SOF = airport('SOF', 'Sofia', 'BG');
const FCO = airport('FCO', 'Rome', 'IT', 'Fiumicino', 'Italy');
const CIA = airport('CIA', 'Rome', 'IT', 'Ciampino', 'Italy');
const RMG = airport('RMG', 'Rome', 'US');
const ORY = airport('ORY', 'Paris (Orly, Val-de-Marne)', 'FR');

const trip = (chain: Airport[], journeyDate = '2025-01-01'): FlightJourney => ({
  id: id++,
  journeyDate,
  datePrecision: 'day',
  isRoundTrip: false,
  notes: null,
  sortIndex: 0,
  createdAt: '',
  updatedAt: '',
  legs: chain
    .slice(1)
    .map((arrivalAirport, i) => ({
      id: id++,
      legOrder: i + 1,
      departureAirport: chain[i],
      arrivalAirport,
      distanceKm: 1,
    }))
    // The API does not promise leg order.
    .reverse(),
});

describe('names', () => {
  it('says the city, not the suburb or the footnote', () => {
    expect(placeName(ORY)).toBe('Paris');
    expect(placeName(airport('MXP', 'Ferno (VA)', 'IT'))).toBe('Milan');
    expect(placeName(airport('NRT', 'Narita', 'JP'))).toBe('Tokyo');
  });

  it('knows short names and other spellings', () => {
    expect(knownCodes('NYC')).toEqual(['JFK', 'EWR', 'LGA']);
    expect(knownCodes('Marrakech')).toEqual(['RAK']);
    expect(knownCodes('malaga')).toEqual(['AGP']);
    expect(knownCodes('Nowhere')).toEqual([]);
    expect(majorCodeNear(-8, 31.63)).toBe('RAK');
    expect(majorCodeNear(0, 0)).toBeNull();
  });
});

describe('rankMatches', () => {
  it('offers every airport of an ambiguous city', () => {
    const match = rankMatches('rome', [FCO, CIA, RMG, SOF]);
    expect(match?.options).toEqual([FCO, CIA, RMG]);
  });

  it('narrows by country', () => {
    expect(rankMatches('rome', [FCO, CIA, RMG], 'US')?.options).toEqual([RMG]);
  });

  it('takes capitals as a code and small letters as a town', () => {
    const bar = airport('XXA', 'Bar', 'ME');
    const code = airport('BAR', 'Elsewhere', 'CN');
    expect(rankMatches('BAR', [bar, code])?.options).toEqual([code]);
    expect(rankMatches('bar', [bar, code])?.options).toEqual([bar]);
  });

  it('says when only the country matched', () => {
    expect(rankMatches('Italy', [FCO, CIA])?.kind).toBe('country');
  });

  it('leaves out heliports', () => {
    const pad = airport('JRA', 'New York', 'US', 'West 30th Street Heliport');
    expect(rankMatches('new york', [pad])).toBeNull();
  });

  it('puts an airport already flown first', () => {
    expect(familiarFirst([FCO, CIA], new Map([['CIA', 3]]))).toEqual([CIA, FCO]);
  });
});

describe('past trips', () => {
  const journeys = [
    trip([SOF, FCO, SOF], '2024-01-01'),
    trip([SOF, FCO, SOF], '2025-01-01'),
    trip([FCO, CIA], '2026-01-01'),
  ];

  it('starts from where trips usually start', () => {
    expect(homeAirport(journeys)?.iataCode).toBe('SOF');
    expect(homeAirport([])).toBeNull();
  });

  it('reads the chain in leg order', () => {
    expect(flownChain(journeys[0])).toEqual([SOF, FCO, SOF]);
  });

  it('offers each route once, most flown first', () => {
    expect(
      repeatTrips(journeys).map((t) => [t.label, t.isReturn]),
    ).toEqual([
      ['Sofia to Rome', true],
      ['Rome to Rome', false],
    ]);
  });
});
