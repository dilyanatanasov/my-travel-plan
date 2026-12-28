import type { Airport, FlightJourney, FlightLeg } from '../../types';
import { legEndpoints, legMode } from '../../components/FlightMap/routeUtils';
import { fold } from './parseTrip';
import { MAJOR_AIRPORTS } from './majorAirports';

/**
 * The city people mean, not the suburb the runway is in: the airports table
 * has Milan's airport in Ferno, and Paris as "Paris (Orly, Val-de-Marne)".
 */
export function placeName(
  airport: Pick<Airport, 'iataCode' | 'city' | 'name'>,
): string {
  const known = cityByCode.get(airport.iataCode);
  if (known) return known;
  const city = airport.city?.split(/\s*[(/,]/)[0].trim();
  return city || airport.name;
}

/** Cities with several airports, and the short names people type for them. */
const METRO: Record<string, string[]> = {
  'new york': ['JFK', 'EWR', 'LGA'],
  london: ['LHR', 'LGW', 'STN', 'LTN', 'LCY'],
  paris: ['CDG', 'ORY', 'BVA'],
  milan: ['MXP', 'LIN', 'BGY'],
  rome: ['FCO', 'CIA'],
  tokyo: ['HND', 'NRT'],
  osaka: ['KIX', 'ITM'],
  seoul: ['ICN', 'GMP'],
  istanbul: ['IST', 'SAW'],
  moscow: ['SVO', 'DME', 'VKO'],
  brussels: ['BRU', 'CRL'],
  warsaw: ['WAW', 'WMI'],
  bangkok: ['BKK', 'DMK'],
  dubai: ['DXB', 'DWC'],
  shanghai: ['PVG', 'SHA'],
  beijing: ['PEK', 'PKX'],
  chicago: ['ORD', 'MDW'],
  washington: ['IAD', 'DCA', 'BWI'],
  toronto: ['YYZ', 'YTZ'],
  houston: ['IAH', 'HOU'],
  dallas: ['DFW', 'DAL'],
  'buenos aires': ['EZE', 'AEP'],
  'sao paulo': ['GRU', 'CGH', 'VCP'],
  'rio de janeiro': ['GIG', 'SDU'],
};

const NICKNAMES: Record<string, string> = {
  nyc: 'new york',
  'new york city': 'new york',
  dc: 'washington',
  'washington dc': 'washington',
  la: 'los angeles',
  sf: 'san francisco',
  rio: 'rio de janeiro',
  marrakech: 'marrakesh',
  kiev: 'kyiv',
  'saint petersburg': 'st petersburg',
  saigon: 'ho chi minh city',
  bombay: 'mumbai',
  bangalore: 'bengaluru',
  'new delhi': 'delhi',
  'kuala lumpar': 'kuala lumpur',
  denpasar: 'bali',
  majorca: 'palma',
  mallorca: 'palma',
};

const titleCase = (name: string) =>
  name.replace(/\b(?!de\b)[a-z]/g, (letter) => letter.toUpperCase());

/** Narita is Tokyo and Gatwick is London, whatever town they stand in. */
const cityByCode = new Map<string, string>([
  ...Object.entries(METRO).flatMap(([city, codes]) =>
    codes.map((code) => [code, titleCase(city)] as const),
  ),
  ...MAJOR_AIRPORTS.map(([code, city]) => [code, city] as const),
]);

/** Codes we can answer for without asking the server which airport it is. */
export function knownCodes(phrase: string): string[] {
  const folded = fold(phrase);
  const name = NICKNAMES[folded] ?? folded;
  return (
    METRO[name] ??
    MAJOR_AIRPORTS.filter(([, city]) => fold(city) === name).map(([code]) => code)
  );
}

/** Kilometres, close enough for "is this city next to that airport". */
export function kmBetween(
  a: readonly [number, number],
  b: readonly [number, number],
): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b[1] - a[1]) * rad) / 2) ** 2 +
    Math.cos(a[1] * rad) *
      Math.cos(b[1] * rad) *
      Math.sin(((b[0] - a[0]) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The major airport serving a spot, for cities spelled another way. */
export function majorCodeNear(lon: number, lat: number): string | null {
  let best: string | null = null;
  let bestKm = 60;
  for (const [code, , majorLon, majorLat] of MAJOR_AIRPORTS) {
    const km = kmBetween([lon, lat], [majorLon, majorLat]);
    if (km < bestKm) {
      bestKm = km;
      best = code;
    }
  }
  return best;
}

const NOT_AN_AIRPORT = /heliport|seaplane|skyport|air ?base|^raf /i;

export type MatchKind = 'code' | 'city' | 'starts' | 'name' | 'country';

function matchKind(airport: Airport, folded: string): MatchKind | null {
  if (airport.iataCode.toLowerCase() === folded) return 'code';
  const city = fold(placeName(airport));
  if (city === folded) return 'city';
  if (city.startsWith(folded)) return 'starts';
  if (fold(airport.name).includes(folded)) return 'name';
  if (fold(airport.country ?? '') === folded) return 'country';
  return null;
}

const MATCH_ORDER: MatchKind[] = ['code', 'city', 'starts', 'name', 'country'];

/**
 * The airports a phrase could mean, best guess first, all of the same
 * quality: when the city matches exactly, near misses are noise.
 */
export function rankMatches(
  phrase: string,
  airports: Airport[],
  countryIso?: string,
): { kind: MatchKind; options: Airport[] } | null {
  const folded = fold(phrase);
  // Typed in capitals it is a code; "bar" and "nice" are towns first.
  const order: MatchKind[] = /^[A-Z]{3}$/.test(phrase.trim())
    ? MATCH_ORDER
    : ['city', 'code', 'starts', 'name', 'country'];
  const usable = airports.filter(
    (airport) =>
      !NOT_AN_AIRPORT.test(airport.name) &&
      (!countryIso || airport.countryIso?.startsWith(countryIso)),
  );
  for (const kind of order) {
    const options = usable.filter((a) => matchKind(a, folded) === kind);
    if (options.length > 0) return { kind, options };
  }
  return null;
}

/** Airports already flown go first: the likeliest meaning is a repeat. */
export function familiarFirst(
  options: Airport[],
  flownCounts: ReadonlyMap<string, number>,
): Airport[] {
  return [...options].sort(
    (a, b) =>
      (flownCounts.get(b.iataCode) ?? 0) - (flownCounts.get(a.iataCode) ?? 0),
  );
}

const sortedLegs = (journey: FlightJourney): FlightLeg[] =>
  [...(journey.legs ?? [])].sort((a, b) => a.legOrder - b.legOrder);

/** Airports in travel order; null when any part went over land. */
export function flownChain(journey: FlightJourney): Airport[] | null {
  const chain: Airport[] = [];
  for (const leg of sortedLegs(journey)) {
    if (legMode(leg) !== 'flight') return null;
    if (!leg.departureAirport || !leg.arrivalAirport) return null;
    if (chain[chain.length - 1]?.id !== leg.departureAirport.id) {
      chain.push(leg.departureAirport);
    }
    chain.push(leg.arrivalAirport);
  }
  return chain.length >= 2 ? chain : null;
}

/** Where trips usually begin: the airport most of them take off from. */
export function homeAirport(journeys: FlightJourney[]): Airport | null {
  const starts = new Map<number, { airport: Airport; count: number }>();
  for (const journey of journeys) {
    const first = sortedLegs(journey)[0];
    const airport = first && legEndpoints(first)?.departure;
    // Cities pose as airports with negative ids; a flight needs a real one.
    if (!airport || airport.id < 0) continue;
    const entry = starts.get(airport.id) ?? { airport, count: 0 };
    entry.count += 1;
    starts.set(airport.id, entry);
  }
  return (
    [...starts.values()].sort((a, b) => b.count - a.count)[0]?.airport ?? null
  );
}

export interface RepeatTrip {
  key: string;
  label: string;
  stops: Airport[];
  isReturn: boolean;
}

/** Routes worth offering again: flown most, then most recently. */
export function repeatTrips(journeys: FlightJourney[], limit = 3): RepeatTrip[] {
  const found = new Map<string, RepeatTrip & { count: number; latest: string }>();
  for (const journey of journeys) {
    const chain = flownChain(journey);
    if (!chain) continue;
    const isReturn =
      chain.length === 3 && chain[0].id === chain[chain.length - 1].id;
    const stops = isReturn ? chain.slice(0, 2) : chain;
    const key = `${stops.map((s) => s.id).join('-')}${isReturn ? 'r' : ''}`;
    const latest = journey.journeyDate ?? '';
    const known = found.get(key);
    if (known) {
      known.count += 1;
      if (latest > known.latest) known.latest = latest;
    } else {
      found.set(key, {
        key,
        label: stops.map(placeName).join(' to '),
        stops,
        isReturn,
        count: 1,
        latest,
      });
    }
  }
  return [...found.values()]
    .filter((trip) => trip.stops.length <= 4)
    .sort((a, b) => b.count - a.count || b.latest.localeCompare(a.latest))
    .slice(0, limit);
}
