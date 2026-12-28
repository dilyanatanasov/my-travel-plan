import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useGetFlightsQuery } from '../../features/flights/flightsApi';
import PosterCanvas from '../../features/poster/PosterCanvas';
import TripPoster from '../../features/poster/TripPoster';
import { heroScene } from '../../features/poster/scenes';
import { ALL_TIME, buildPeriodStory } from '../../features/share/studio/buildStory';
import RegionProgress from './RegionProgress';
import type { Country, FlightJourney, Visit } from '../../types';

interface OverviewPanelProps {
  countries: Country[];
  visits: Visit[];
  tripCount: number;
  /** Visited bonus places (ISO territories) - shown, never counted. */
  territoryCount: number;
  transitCount: number;
  worldPercent: number;
  totalCountries: number;
  homeCountry: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days between a journey date and today; negative means in the past. */
function daysFromToday(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(dateStr);
  date.setHours(0, 0, 0, 0);
  return Math.round((date.getTime() - today.getTime()) / DAY_MS);
}

/**
 * The Overview: how much of the world, over the planet itself; then "when do
 * I travel next" and "where did I just come back from", each a poster that
 * opens on the map; then the regions still unfinished.
 *
 * Upcoming journeys fall out of data we already hold: one dated in the future
 * is logged but not taken. Nothing new is stored.
 */
function OverviewPanel({
  countries,
  visits,
  tripCount,
  territoryCount,
  transitCount,
  worldPercent,
  totalCountries,
  homeCountry,
}: OverviewPanelProps) {
  const { data: journeys = [] } = useGetFlightsQuery();

  const { next, last } = useMemo(() => {
    let next: { journey: FlightJourney; days: number } | null = null;
    let last: { journey: FlightJourney; days: number } | null = null;

    for (const journey of journeys) {
      if (!journey.journeyDate) continue;
      const days = daysFromToday(journey.journeyDate);
      if (days >= 0) {
        // Soonest future journey wins.
        if (!next || days < next.days) next = { journey, days };
      } else if (!last || days > last.days) {
        // Least-negative past journey is the most recent one.
        last = { journey, days };
      }
    }
    return { next, last };
  }, [journeys]);

  const hero = useMemo(
    () => heroScene(buildPeriodStory({ journeys, countries, visits }, ALL_TIME)),
    [journeys, countries, visits],
  );

  const extras = [
    territoryCount > 0 &&
      `${territoryCount} ${territoryCount === 1 ? 'territory' : 'territories'}`,
    transitCount > 0 &&
      `${transitCount} ${transitCount === 1 ? 'country' : 'countries'} in transit`,
  ].filter(Boolean);

  return (
    <div>
      <section className="relative h-[27rem] overflow-hidden bg-globe-sky text-[#fdf3e3] p-5">
        <PosterCanvas draw={hero} className="absolute inset-0 w-full h-full" />
        <div className="relative">
          <p className="font-display">
            <span className="block text-[4.5rem] leading-[0.95]">{tripCount}</span>
            <span className="block text-[1.75rem] leading-tight">
              {tripCount === 1 ? 'country' : 'countries'} visited
            </span>
          </p>
          <p className="mt-2 text-[15px] leading-snug text-[#cfe0d9]">
            {worldPercent}% of the world&apos;s {totalCountries}.{' '}
            {homeCountry === 'Not set' ? (
              <Link
                to="/settings"
                className="font-semibold text-[#ffd23f] underline underline-offset-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]"
              >
                Set your home country
              </Link>
            ) : (
              `Home is ${homeCountry}.`
            )}
            {extras.length > 0 && (
              <span className="block">Plus {extras.join(' and ')}.</span>
            )}
          </p>
        </div>
      </section>

      {next && (
        <TripPoster journey={next.journey} countries={countries} days={next.days} isUpcoming />
      )}
      {last && (
        <TripPoster
          journey={last.journey}
          countries={countries}
          days={Math.abs(last.days)}
          isUpcoming={false}
        />
      )}

      <div className="p-5 pb-8 space-y-4">
        <RegionProgress countries={countries} visits={visits} />
        {!next && !last && (
          <p className="text-[15px] text-ink-muted">
            Tap any country on the map to mark it visited, or add a flight and
            watch it fly. Future-dated flights show up here as your next trip.
          </p>
        )}
      </div>
    </div>
  );
}

export default OverviewPanel;
