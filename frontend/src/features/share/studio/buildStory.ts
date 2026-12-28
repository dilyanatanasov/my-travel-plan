import { getContinent } from '../../../components/FlightMap/continentUtils';
import { placeName } from '../../tripEntry/places';
import { visitDay } from '../../visits/visitDate';
import type { Alpha3, Country, FlightJourney, LonLatTuple, Visit } from '../../../types';
import { geoDistance } from 'd3-geo';
import { legEndpoints, legMode } from '../../../components/FlightMap/routeUtils';
import { formatJourneyDate } from '../../../utils/journeyDate';
import { compareJourneys, journeyYear } from '../../book/buildBook';
import type { ShareStory, StoryLeg, StoryPlace, StoryTrip } from './types';

export interface StoryInput {
  journeys: FlightJourney[];
  countries: Country[];
  visits: Visit[];
  /** Alpha-2 of the home country. */
  homeIso2?: string | null;
  /** YYYY-MM-DD; tests pin it. */
  today?: string;
}

export const ALL_TIME = 'all';

const isBeenThere = (visit: Visit) => {
  const type = visit.visitType || 'trip';
  return type === 'trip' || type === 'home' || type === 'lived';
};

const sortedLegs = (journey: FlightJourney) =>
  [...(journey.legs ?? [])].sort((a, b) => a.legOrder - b.legOrder);

/** A future-dated journey is a plan, the same rule the stats follow. */
function pastJourneys({ journeys, today }: StoryInput): FlightJourney[] {
  const now = today ?? new Date().toISOString().slice(0, 10);
  return journeys
    .filter((j) => !j.journeyDate || j.journeyDate.slice(0, 10) <= now)
    .sort(compareJourneys);
}

/** Years come from the text: Date would move 1 January west of UTC. */
const visitYear = (visit: Visit) => Number(visitDay(visit)?.slice(0, 4)) || null;

function tripDateLabel(journey: FlightJourney, withYear: boolean): string | null {
  const year = journeyYear(journey);
  if (!journey.journeyDate || year === null) return null;
  const precision = journey.datePrecision || 'day';
  if (precision === 'year') return withYear ? String(year) : null;
  const [, month, day] = journey.journeyDate.slice(0, 10).split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (withYear) return date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  return date.toLocaleDateString(
    'en-GB',
    precision === 'day' ? { day: 'numeric', month: 'short' } : { month: 'short' },
  );
}

function isoIndex(countries: Country[]) {
  return new Map<string, Country>(countries.map((c) => [c.isoCode2, c]));
}

function toTrip(
  journey: FlightJourney,
  byIso2: Map<string, Country>,
  dateLabel: string | null,
): StoryTrip {
  const legs: StoryLeg[] = [];
  for (const leg of sortedLegs(journey)) {
    const ends = legEndpoints(leg);
    if (!ends) continue;
    const place = (end: typeof ends.departure, isCity: boolean): StoryPlace => ({
      name: isCity ? end.city || end.name : placeName(end),
      code: isCity ? null : end.iataCode,
      lon: Number(end.longitude),
      lat: Number(end.latitude),
      iso3: (end.countryIso && byIso2.get(end.countryIso)?.isoCode) || null,
    });
    const from = place(ends.departure, !leg.departureAirport);
    const to = place(ends.arrival, !leg.arrivalAirport);
    if (![from.lon, from.lat, to.lon, to.lat].every(Number.isFinite)) continue;
    legs.push({ id: leg.id, from, to, mode: legMode(leg), km: Number(leg.distanceKm) || 0 });
  }
  return { dateLabel, legs };
}

function totals(trips: StoryTrip[]) {
  const legs = trips.flatMap((trip) => trip.legs);
  const flown = legs.filter((leg) => leg.mode === 'flight');
  const sum = (list: StoryLeg[]) => list.reduce((n, leg) => n + leg.km, 0);
  return {
    flights: flown.length,
    km: Math.round(sum(flown)),
    overlandKm: Math.round(sum(legs) - sum(flown)),
  };
}

const placesOf = (trips: StoryTrip[]) =>
  trips.flatMap((trip) => trip.legs.flatMap((leg) => [leg.from, leg.to]));

const storyCountry = ({ isoCode, isoCode2, name }: Country) => ({
  iso3: isoCode,
  name,
  continent: getContinent(isoCode2),
});

/** Newest year first, then all time. */
export function listPeriods(input: StoryInput): { key: string; label: string }[] {
  const now = input.today ?? new Date().toISOString().slice(0, 10);
  const years = new Set<number>();
  for (const journey of pastJourneys(input)) {
    const year = journeyYear(journey);
    if (year !== null && journey.legs?.length) years.add(year);
  }
  for (const visit of input.visits) {
    const year = visitYear(visit);
    if (year && isBeenThere(visit) && visitDay(visit)! <= now) years.add(year);
  }
  return [
    ...[...years].sort((a, b) => b - a).map((y) => ({ key: String(y), label: String(y) })),
    { key: ALL_TIME, label: 'All time' },
  ];
}

export function buildPeriodStory(input: StoryInput, key: string): ShareStory {
  const byIso2 = isoIndex(input.countries);
  const past = pastJourneys(input);
  const been = input.visits.filter((v) => v.country && isBeenThere(v));
  const home = new Set<string>(
    been.filter((v) => v.visitType === 'home').map((v) => v.country.isoCode),
  );
  const homeIso3 = input.homeIso2 ? byIso2.get(input.homeIso2)?.isoCode : undefined;
  if (homeIso3) home.add(homeIso3);

  const counted = new Map<Alpha3, Country>();
  const year = key === ALL_TIME ? null : Number(key);
  const chosen = year === null ? past : past.filter((j) => journeyYear(j) === year);
  const trips = chosen
    .map((j) => toTrip(j, byIso2, tripDateLabel(j, year === null)))
    .filter((trip) => trip.legs.length > 0);

  if (year === null) {
    for (const { country } of been) {
      if (!country.isTerritory) counted.set(country.isoCode, country);
    }
  } else {
    // Only ever changed planes there: seen from the terminal, not visited.
    const beenIso = new Set<string>(been.map((v) => v.country.isoCode));
    const passedThrough = new Set<string>(
      input.visits
        .filter((v) => v.visitType === 'transit' && !beenIso.has(v.country?.isoCode))
        .map((v) => v.country?.isoCode),
    );
    const byIso3 = new Map(input.countries.map((c) => [c.isoCode as string, c]));
    const now = input.today ?? new Date().toISOString().slice(0, 10);
    const touched = [
      ...placesOf(trips).map((p) => p.iso3 as string | null),
      ...been
        .filter((v) => visitYear(v) === year && visitDay(v)! <= now)
        .map((v) => v.country.isoCode as string),
    ];
    for (const iso of touched) {
      if (!iso || home.has(iso) || passedThrough.has(iso)) continue;
      const country = byIso3.get(iso);
      if (country && !country.isTerritory) counted.set(country.isoCode, country);
    }
  }

  const lit = new Set<Alpha3>(counted.keys());
  home.forEach((iso) => lit.add(iso as Alpha3));
  return {
    kind: year === null ? 'all' : 'year',
    title: year === null ? 'My travels' : `My ${year}`,
    period: year === null ? 'so far' : `in ${year}`,
    trips,
    countries: [...counted.values()].map(storyCountry),
    lit: [...lit],
    ...totals(trips),
  };
}

/** The stop the trip was about: the one farthest from where it began. */
export function tripDestination(legs: StoryLeg[]): StoryPlace | null {
  if (legs.length === 0) return null;
  const start: LonLatTuple = [legs[0].from.lon, legs[0].from.lat];
  const away = (p: StoryPlace) => geoDistance(start, [p.lon, p.lat]);
  const farthest = legs.map((l) => l.to).reduce((best, p) => (away(p) > away(best) ? p : best));
  // A trip that does not come back is about where it ended.
  const last = legs[legs.length - 1].to;
  return away(last) > away(farthest) / 2 ? last : farthest;
}

/** One journey. The owner asked for it by name, so a future one is fine. */
export function buildTripStory(
  journey: FlightJourney,
  countries: Country[],
  homeIso2?: string | null,
): ShareStory {
  const byIso2 = isoIndex(countries);
  const byIso3 = new Map(countries.map((c) => [c.isoCode, c]));
  const homeIso3 = homeIso2 ? byIso2.get(homeIso2)?.isoCode : undefined;
  const trip = toTrip(journey, byIso2, tripDateLabel(journey, false));
  const touched = [
    ...new Set(placesOf([trip]).flatMap((p) => (p.iso3 ? [p.iso3] : []))),
  ];
  const date = formatJourneyDate(journey, 'long');
  return {
    kind: 'trip',
    title: tripDestination(trip.legs)?.name ?? 'A journey',
    period: date ?? '',
    trips: trip.legs.length ? [trip] : [],
    countries: touched
      .filter((iso3) => iso3 !== homeIso3)
      .flatMap((iso3) => byIso3.get(iso3) ?? [])
      .map(storyCountry),
    lit: touched,
    ...totals([trip]),
  };
}
