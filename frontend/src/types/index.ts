/*
  Two ISO conventions live in this app and they are not interchangeable:
  countries are keyed by alpha-3 ("BGR"), because that is what the map's
  TopoJSON gives us, while airports store alpha-2 ("BG").

  Comparing one to the other compiles fine and matches nothing, which is
  exactly what happened in the country detail card: a country with flights
  showed no airports and no journeys, with no error anywhere. Branding them
  makes that a type error instead of a silent empty list.

  They are still strings at runtime — the brand exists only at compile time.
*/
/** [longitude, latitude], the order d3 and GeoJSON use. */
export type LonLatTuple = [number, number];

/**
 * ISO 3166-1 alpha-2 - except the UK's four countries, which carry their
 * ISO 3166-2 code (GB-ENG, GB-SCT, GB-WLS, GB-NIR). Never assume 2 chars.
 */
export type Alpha2 = string & { readonly __iso: 'alpha2' };
export type Alpha3 = string & { readonly __iso: 'alpha3' };

/** Assert a raw string is alpha-2. Use only where the source guarantees it. */
export const asAlpha2 = (code: string): Alpha2 => code as Alpha2;
/** Assert a raw string is alpha-3. Use only where the source guarantees it. */
export const asAlpha3 = (code: string): Alpha3 => code as Alpha3;

export interface Country {
  id: number;
  name: string;
  /** Alpha-3, matching the map's geography keys. */
  isoCode: Alpha3;
  /** Alpha-2 (or ISO 3166-2 for the UK's countries), matching what airports and cities store. */
  isoCode2: Alpha2;
  /**
   * Bonus place: an ISO territory (Puerto Rico, the Faroes). Markable and
   * painted like a country, excluded from every "of the world" count.
   * Optional because cached responses from older deploys lack the field.
   */
  isTerritory?: boolean;
  createdAt: string;
}

export type VisitType = 'trip' | 'transit' | 'home' | 'wishlist' | 'lived';
export type VisitSource = 'manual' | 'flight';

export interface Visit {
  id: number;
  countryId: number;
  country: Country;
  visitedAt: string | null;
  notes: string | null;
  visitType: VisitType;
  source: VisitSource;
  flightJourneyId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVisitDto {
  countryId?: number;
  countryIso?: string;
  visitedAt?: string | null;
  notes?: string | null;
  visitType?: VisitType;
}

export interface UpdateVisitDto {
  /** Date only, YYYY-MM-DD; null clears it. */
  visitedAt?: string | null;
  notes?: string | null;
  visitType?: VisitType;
}

// Airport types
export interface Airport {
  id: number;
  iataCode: string;
  icaoCode: string | null;
  name: string;
  city: string | null;
  country: string | null;
  /** Alpha-2. Not the same convention as Country.isoCode. */
  countryIso: Alpha2 | null;
  latitude: number;
  longitude: number;
  createdAt: string;
}

/** How a leg was travelled. Land modes connect cities, not airports. */
export type TravelMode = 'flight' | 'train' | 'car' | 'bus' | 'ferry';

/** A city endpoint for land legs - GeoNames-seeded world geography. */
export interface CityRef {
  id: number;
  name: string;
  countryIso: Alpha2;
  latitude: number;
  longitude: number;
  population?: number;
}

// Flight types
export interface FlightLeg {
  id: number;
  legOrder: number;
  /** Absent on older payloads; treat as 'flight'. */
  travelMode?: TravelMode;
  /*
    Each end is exactly one of airport or city (DB CHECK). All-flight
    journeys - everything created before land travel - always carry both
    airports, which is why most flight-only code paths can keep using
    legEndpoints() from routeUtils instead of null-checking here.
  */
  departureAirport: Airport | null;
  arrivalAirport: Airport | null;
  departureCity?: CityRef | null;
  arrivalCity?: CityRef | null;
  distanceKm: number;
}

/** Present on composed split-ticket results (separate bookings via a hub). */
export interface SelfTransferInfo {
  hub: string;
  bookings: { label: string; price: number; deepLink: string }[];
}

export interface FlightJourney {
  id: number;
  journeyDate: string | null;
  /** How much of journeyDate the user asserted; date is period start. */
  datePrecision: 'day' | 'month' | 'year';
  isRoundTrip: boolean;
  notes: string | null;
  legs: FlightLeg[];
  /** Present on create when a ground transfer split the chain (e.g. NRT→HND). */
  splitInto?: number;
  /**
   * User-controlled tie-breaker: dated journeys order by (journeyDate,
   * sortIndex), undated purely by sortIndex. Lower plays first.
   */
  sortIndex: number;
  createdAt: string;
  updatedAt: string;
}

/** One stop in a mixed-mode chain: exactly one of the two ids. */
export interface TravelStop {
  airportId?: number;
  cityId?: number;
}

export interface CreateFlightDto {
  journeyDate?: string;
  datePrecision?: 'day' | 'month' | 'year';
  isRoundTrip?: boolean;
  notes?: string;
  /** All-flight chain of airport IDs: [VAR_id, IST_id, LIS_id]. */
  airportIds?: number[];
  /** Mixed-mode chain; wins over airportIds when present. */
  stops?: TravelStop[];
  /** One per hop, aligned with stops; omitted means all flights. */
  modes?: TravelMode[];
  /** Terrain-route km per hop; 0 = keep the server's haversine. */
  routeDistancesKm?: number[];
}

export interface UpdateFlightDto {
  journeyDate?: string;
  datePrecision?: 'day' | 'month' | 'year';
  isRoundTrip?: boolean;
  notes?: string;
  /** Full replacement airport chain; legs are rebuilt server-side. */
  airportIds?: number[];
  /** Mixed-mode replacement chain, same shape as create. */
  stops?: TravelStop[];
  modes?: TravelMode[];
  /** Terrain-route km per hop; 0 = keep the server's haversine. */
  routeDistancesKm?: number[];
}

// Statistics types
export interface YearStats {
  year: number;
  flights: number;
  distanceKm: number;
}

export interface MonthStats {
  year: number;
  month: number;
  flights: number;
  distanceKm: number;
}

export interface AirportVisitCount {
  airportId: number;
  iataCode: string;
  name: string;
  city: string;
  country: string;
  visitCount: number;
}

export interface RouteCount {
  fromAirportId: number;
  fromIataCode: string;
  fromCity: string;
  toAirportId: number;
  toIataCode: string;
  toCity: string;
  count: number;
  distanceKm: number;
}

/**
 * The cheap subset of FlightStats the map's initial view needs. Served by
 * GET /flights/summary via a COUNT/SUM, so the home page no longer pulls the
 * full journey graph just to show a flight count and a distance.
 */
export interface FlightSummary {
  totalFlights: number;
  totalJourneys: number;
  totalDistanceKm: number;
  /** Land km - never mixed into "distance flown" (owner decision). */
  overlandDistanceKm?: number;
}

export interface FlightStats {
  // Core stats
  totalFlights: number;
  totalJourneys: number;
  totalDistanceKm: number;

  // Time-based
  byYear: YearStats[];
  byMonth: MonthStats[];
  strongestYear: YearStats | null;
  strongestMonth: MonthStats | null;

  // Records
  longestFlight: {
    departureIata: string;
    departureCity: string;
    arrivalIata: string;
    arrivalCity: string;
    distanceKm: number;
  } | null;
  shortestFlight: {
    departureIata: string;
    departureCity: string;
    arrivalIata: string;
    arrivalCity: string;
    distanceKm: number;
  } | null;
  mostVisitedAirports: AirportVisitCount[];
  mostCommonRoutes: RouteCount[];

  // Geographic
  uniqueAirports: number;
  uniqueCountries: number;
  countriesVisited: string[];

  // Creative
  earthCircumferences: number;
  moonDistancePercent: number;
  estimatedFlightHours: number;
  walkingYears: number;

  // Land travel - the overland tally, separate by decision.
  overlandDistanceKm?: number;
  overlandLegs?: number;
  overlandByMode?: { mode: TravelMode; legs: number; distanceKm: number }[];
}

// Flight Search Types
export type CabinClass = 'economy' | 'premium_economy' | 'business' | 'first';
export type SafetyWarning = 'banned' | 'caution' | 'safe';

export interface CarrierDto {
  code: string;
  name: string;
  logoUrl?: string;
  safetyWarning: SafetyWarning;
}

export interface LayoverDto {
  airport: string;
  airportName: string;
  durationMinutes: number;
}

export interface FlightSegmentDto {
  segmentId: string;
  flightNumber: string;
  departureAirport: string;
  departureAirportName: string;
  arrivalAirport: string;
  arrivalAirportName: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  marketingCarrier: CarrierDto;
  operatingCarrier: CarrierDto;
  cabinClass?: string;
}

export interface FlightLegDto {
  legId: string;
  departureAirport: string;
  departureAirportName: string;
  arrivalAirport: string;
  arrivalAirportName: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  stopCount: number;
  segments: FlightSegmentDto[];
  layovers: LayoverDto[];
  carriers: CarrierDto[];
}

export interface PricingOptionDto {
  price: number;
  currency: string;
  agentName: string;
  agentLogoUrl?: string;
  deepLink: string;
  cabinClass?: string;
  fareFamily?: string;
}

export interface FlightResultDto {
  itineraryId: string;
  outboundLeg: FlightLegDto;
  returnLeg?: FlightLegDto;
  totalDurationMinutes: number;
  totalStops: number;
  pricingOptions: PricingOptionDto[];
  lowestPrice: number;
  currency: string;
  safetyWarnings: {
    hasBannedCarrier: boolean;
    hasCautionCarrier: boolean;
    carriers: { code: string; name: string; warning: SafetyWarning }[];
  };
  eco?: {
    isEcoContender: boolean;
    co2Emission?: number;
  };
  selfTransfer?: SelfTransferInfo;
  /** Built from cached surface prices: dates + indicative total, no times. */
  isEstimate?: boolean;
}
