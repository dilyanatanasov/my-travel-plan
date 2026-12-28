import { useMemo } from 'react';
import {
  useGetFlightsQuery,
  useGetFlightStatsQuery,
} from '../../features/flights/flightsApi';
import { useGetCountriesQuery } from '../../features/visits/visitsApi';
import CountryShapes, { type ShapedCountry } from '../../features/poster/CountryShapes';
import PosterCanvas from '../../features/poster/PosterCanvas';
import { lapsScene, tripScene } from '../../features/poster/scenes';
import { buildTripStory } from '../../features/share/studio/buildStory';
import { formatKm } from '../../features/share/studio/painter';
import { computeTravelRecords } from '../../features/stats/records';
import { placeName } from '../../features/tripEntry/places';
import type { FlightStats as Stats } from '../../types';
import { MONTH_NAMES } from '../../utils/journeyDate';
import { getContinent } from '../FlightMap/continentUtils';
import { legEndpoints, legMode } from '../FlightMap/routeUtils';
import ModeIcon from '../ui/ModeIcon';
import YearBlock from './YearBlock';

const EARTH_KM = 40_075;

function nextTimeAround(times: number): string {
  const next = Math.floor(times) + 1;
  const km = formatKm(Math.max(Math.round(((next - times) * EARTH_KM) / 100) * 100, 100));
  const goal = next === 1 ? 'once' : next === 2 ? 'twice' : `${next} times`;
  return `About ${km} km more and you have been around ${goal}`;
}

/** Shared shell for "nothing here yet" and "that did not load". */
function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="min-h-[26rem] bg-globe-sky text-[#fdf3e3] px-6 pt-24 pb-12">
      <h3 className="font-display text-4xl leading-tight max-w-md">{title}</h3>
      <p className="mt-3 max-w-md text-[#cfe0d9]">{body}</p>
    </div>
  );
}

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

type RecordFlight = NonNullable<Stats['longestFlight']>;

/** "Istanbul to Tokyo", not the suburbs the runways are in. */
const flightName = (flight: RecordFlight) =>
  [
    { iataCode: flight.departureIata, city: flight.departureCity },
    { iataCode: flight.arrivalIata, city: flight.arrivalCity },
  ]
    .map((end) => placeName({ ...end, name: end.iataCode }))
    .join(' to ');

/** One block of colour per story; two columns where there is room. */
function FlightStats() {
  const { data: stats, isLoading, error } = useGetFlightStatsQuery();
  const { data: journeys = [] } = useGetFlightsQuery();
  const { data: countries = [] } = useGetCountriesQuery();
  // A one-entry "streak" is just a trip, so records only show once they
  // say something.
  const records = useMemo(() => computeTravelRecords(journeys), [journeys]);

  const laps = useMemo(() => lapsScene(stats?.earthCircumferences ?? 0), [stats]);

  const longest = stats?.longestFlight ?? null;
  const longestScene = useMemo(() => {
    if (!longest) return null;
    for (const journey of journeys) {
      const legs = (journey.legs ?? []).filter((leg) => {
        const ends = legEndpoints(leg);
        return (
          legMode(leg) === 'flight' &&
          ends?.departure.iataCode === longest.departureIata &&
          ends.arrival.iataCode === longest.arrivalIata
        );
      });
      if (legs.length === 0) continue;
      const story = buildTripStory({ ...journey, legs: legs.slice(0, 1) }, countries);
      return tripScene(story.trips[0]?.legs ?? [], story.lit, { crown: 150 });
    }
    return null;
  }, [longest, journeys, countries]);

  const reached = useMemo(() => {
    const isoByName = new Map(countries.map((c) => [c.name, c.isoCode2 as string]));
    // The airports table spells some countries its own way.
    for (const leg of journeys.flatMap((journey) => journey.legs ?? [])) {
      for (const airport of [leg.departureAirport, leg.arrivalAirport]) {
        if (airport?.country && airport.countryIso) isoByName.set(airport.country, airport.countryIso);
      }
    }
    const iso3 = new Map(countries.map((c) => [c.isoCode2 as string, c.isoCode as string]));
    const names = stats?.countriesVisited ?? [];
    const continents = new Set<string>(
      names.map((name) => getContinent(isoByName.get(name) ?? null)),
    );
    continents.delete('Unknown');
    return {
      shapes: names.map(
        (name): ShapedCountry => ({ name, iso3: iso3.get(isoByName.get(name) ?? '') ?? null }),
      ),
      continents: continents.size,
    };
  }, [stats, journeys, countries]);

  if (isLoading) {
    return (
      <div className="grid lg:grid-cols-2 animate-pulse" aria-label="Loading statistics">
        {['bg-[#256d9f]', 'bg-[#ffd23f]', 'bg-[#5a1c38]', 'bg-[#c4411c]'].map((tone) => (
          <div key={tone} className={`h-72 opacity-60 ${tone}`} />
        ))}
      </div>
    );
  }

  /*
    Both of these used to `return null`, so anyone who opened Statistics
    before logging a flight, which is everyone on their first visit, got a
    blank panel and no way to tell a working empty app from a broken one.
  */
  if (error || !stats) {
    return (
      <EmptyState
        title="Statistics are unavailable"
        body="We couldn't load your flight stats just now. Refreshing usually sorts it."
      />
    );
  }
  const surface = stats.overlandByMode ?? [];
  if (stats.totalFlights === 0 && surface.length === 0) {
    return (
      <EmptyState
        title="No flights logged yet"
        body="Add a flight from the map and this fills up: distance flown, time in the air, your busiest year, and how far up to the Moon you've got."
      />
    );
  }

  /*
    Kept apart from every flight number: a train ride must never inflate
    "distance flown". Ground and sea are different bragging rights (owner,
    2026-08-19).
  */
  const surfaceBlocks = [
    { title: 'overland', noun: 'trip', rows: surface.filter((row) => row.mode !== 'ferry') },
    { title: 'at sea', noun: 'sailing', rows: surface.filter((row) => row.mode === 'ferry') },
  ].filter((block) => block.rows.length > 0);

  const { newCountryStreak: streak, maxContinentsInYear: spread } = records;
  const month = stats.strongestMonth;
  const facts: [string, string][] = [
    [`${Math.round(stats.estimatedFlightHours)} hours`, 'in the air, estimated'],
    [`${stats.moonDistancePercent.toFixed(1)}%`, 'of the way to the Moon'],
    [`${stats.walkingYears.toFixed(1)} years`, 'if you had walked it'],
  ];
  if (month) {
    facts.push([
      `${MONTH_NAMES[month.month - 1].slice(0, 3)} ${month.year}`,
      `your busiest month: ${plural(month.flights, 'flight')}, ${formatKm(month.distanceKm)} km`,
    ]);
  }
  if (spread && spread.continents >= 2) {
    facts.push([`${spread.continents} continents`, `the most in one year, ${spread.year}`]);
  }
  if (streak && streak.years >= 2) {
    facts.push([
      `${streak.years} years`,
      `in a row with somewhere new, ${streak.start} to ${streak.end}`,
    ]);
  }

  return (
    <div className="grid lg:grid-cols-2">
      {stats.totalFlights > 0 && (
        <>
          <section className="bg-gradient-to-b from-[#256d9f] to-[#33739c] text-white p-5 pt-20 lg:pt-7">
            <h3 className="font-display text-5xl leading-none">
              {formatKm(stats.totalDistanceKm)} km
            </h3>
            <p className="mt-2 font-semibold">
              flown on {plural(stats.totalFlights, 'flight')},{' '}
              {stats.earthCircumferences.toFixed(1)} times around the Earth
            </p>
            <p className="mt-0.5">{plural(stats.totalJourneys, 'journey')} in all</p>
            <PosterCanvas
              draw={laps}
              label={`${stats.earthCircumferences.toFixed(2)} times around the Earth`}
              className="w-full mt-5 h-20"
            />
            <p className="font-semibold">{nextTimeAround(stats.earthCircumferences)}</p>
          </section>

          <YearBlock byYear={stats.byYear} strongestYear={stats.strongestYear} />

          {longest && (
            <section className="relative min-h-[27rem] overflow-hidden bg-[#5a1c38] text-[#fbdcc9] p-5 pt-7 flex flex-col">
              {longestScene && (
                <PosterCanvas draw={longestScene} className="absolute inset-0 w-full h-full" />
              )}
              <div className="relative">
                <p className="font-semibold">Longest flight</p>
                <h3 className="font-display text-[2.5rem] leading-[1.05] text-white line-clamp-2">
                  {flightName(longest)}
                </h3>
                <p className="mt-1 font-semibold">{formatKm(longest.distanceKm)} km</p>
              </div>
              {stats.shortestFlight && stats.totalFlights > 1 && (
                <p className="relative mt-auto font-semibold text-white">
                  Shortest: {flightName(stats.shortestFlight)},{' '}
                  {formatKm(stats.shortestFlight.distanceKm)} km
                </p>
              )}
            </section>
          )}

          <section className="bg-[#c4411c] text-white p-5 py-7">
            <h3 className="font-display text-5xl leading-none">
              {plural(stats.uniqueCountries, 'country', 'countries')}
            </h3>
            <p className="mt-2 font-semibold">
              reached by plane
              {reached.continents > 1 && `, on ${reached.continents} continents`}
            </p>
            <CountryShapes countries={reached.shapes} />
          </section>

          <section className="bg-[#17191c] text-white p-5 py-7">
            <h3 className="font-display text-3xl">
              {plural(stats.uniqueAirports, 'airport')}
            </h3>
            {stats.mostVisitedAirports.length > 0 && (
              <>
                <p className="mt-1 text-[#c1c8cf]">The ones you use most</p>
                <ol className="mt-4 space-y-1.5">
                  {stats.mostVisitedAirports.slice(0, 5).map((airport) => (
                    <li
                      key={airport.airportId}
                      className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] gap-1 rounded-md bg-[#25292e] px-3 py-3 font-semibold"
                    >
                      <span className="text-[#ffd23f]">{airport.iataCode}</span>
                      <span className="truncate">
                        {placeName({
                          iataCode: airport.iataCode,
                          city: airport.city,
                          name: airport.iataCode,
                        })}
                      </span>
                      <span className="text-[#c1c8cf]">{plural(airport.visitCount, 'time')}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>

          <section className="p-5 py-7">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-6">
              {facts.map(([figure, meaning]) => (
                <div key={meaning} className="flex flex-col">
                  <dt className="order-2 text-[15px] text-ink-muted mt-1">{meaning}</dt>
                  <dd className="font-display text-2xl leading-none text-secondary-text">
                    {figure}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}

      {surfaceBlocks.map(({ title, noun, rows }, i) => (
        <section
          key={title}
          className={`bg-[#0f3d3e] text-[#fdf3e3] p-5 py-7 ${
            stats.totalFlights === 0 && i === 0 ? 'pt-20 lg:pt-7' : ''
          } ${surfaceBlocks.length === 1 ? 'lg:col-span-2' : ''}`}
        >
          <h3 className="font-display text-3xl">
            {formatKm(rows.reduce((sum, row) => sum + row.distanceKm, 0))} km {title}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {rows.map((row) => (
              <li key={row.mode} className="flex items-center gap-3">
                <ModeIcon mode={row.mode} className="w-5 h-5 text-[#8cd0c6]" />
                <span className="font-semibold">{formatKm(row.distanceKm)} km</span>
                <span className="text-[#cfe0d9]">
                  {plural(row.legs, noun)}
                  {noun === 'trip' && ` by ${row.mode}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default FlightStats;
