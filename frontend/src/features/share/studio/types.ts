import type { Continent } from '../../../components/FlightMap/continentUtils';
import type { Alpha3, TravelMode } from '../../../types';

/** One end of a leg, resolved from an airport or a city. */
export interface StoryPlace {
  /** City name, the way people say it. */
  name: string;
  /** IATA code; null for a city reached over land. */
  code: string | null;
  lon: number;
  lat: number;
  iso3: Alpha3 | null;
}

export interface StoryLeg {
  id: number;
  from: StoryPlace;
  to: StoryPlace;
  mode: TravelMode;
  km: number;
}

export interface StoryTrip {
  /** Short date at the precision the owner gave ("14 Feb", "Feb"); null if only the year is known. */
  dateLabel: string | null;
  legs: StoryLeg[];
}

/**
 * Everything a poster or a film shows, already counted. Drawing code never
 * looks at journeys or visits, so the picture cannot disagree with itself.
 */
export interface ShareStory {
  kind: 'year' | 'all' | 'trip';
  /** "My 2026", "My travels", or the destination for one trip. */
  title: string;
  /** "in 2026", "so far", or the trip's date. */
  period: string;
  trips: StoryTrip[];
  /** Countries that count, home left out for a year or a trip. */
  countries: { iso3: Alpha3; name: string; continent: Continent }[];
  /** Countries painted on the globe: the counted ones plus home. */
  lit: Alpha3[];
  flights: number;
  /** Flown kilometres only; land travel is never mixed in. */
  km: number;
  overlandKm: number;
}

export type PosterId = 'orbit' | 'contrails' | 'collection' | 'departures' | 'places' | 'trip';

/** 4:5 for feeds, 9:16 for stories. */
export type PosterFormat = 'post' | 'story';

export const FORMAT_SIZE: Record<PosterFormat, { width: number; height: number }> = {
  post: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

/** A film is a pure function of time: any second can be drawn, in any order. */
export interface Film {
  width: number;
  height: number;
  /** Seconds. */
  duration: number;
  draw: (ctx: CanvasRenderingContext2D, seconds: number) => void;
}

export class ShareStudioError extends Error {}
