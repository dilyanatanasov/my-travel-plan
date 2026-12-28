import { useCallback, useMemo } from 'react';
import type { Country, FlightJourney } from '../../types';
import { formatJourneyDate } from '../../utils/journeyDate';
import { journeyRouteLabel } from '../../components/FlightMap/routeUtils';
import { useMapFocus } from '../map/MapFocusContext';
import { buildTripStory } from '../share/studio/buildStory';
import { formatKm, prepareRoutes } from '../share/studio/painter';
import { placeName } from '../tripEntry/places';
import PosterCanvas from './PosterCanvas';
import { tripScene } from './scenes';
import { relativeDay, tripTitle } from './tripWords';

interface TripPosterProps {
  journey: FlightJourney;
  countries: Country[];
  /** Days until it starts, or since it did. */
  days: number;
  isUpcoming: boolean;
}

/** One journey as a poster. The button closes the panel and flies it. */
function TripPoster({ journey, countries, days, isUpcoming }: TripPosterProps) {
  const { focusJourney } = useMapFocus();
  const story = useMemo(() => buildTripStory(journey, countries), [journey, countries]);
  const legs = useMemo(
    () =>
      (story.trips[0]?.legs ?? []).map((leg) => {
        const named = (end: typeof leg.from) =>
          end.code ? placeName({ iataCode: end.code, city: end.name, name: end.name }) : end.name;
        return {
          ...leg,
          from: { ...leg.from, name: named(leg.from) },
          to: { ...leg.to, name: named(leg.to) },
        };
      }),
    [story],
  );
  const draw = useMemo(() => tripScene(legs, story.lit, { crown: 142, sun: true }), [legs, story]);
  const prepare = useCallback(() => prepareRoutes(legs), [legs]);

  const isFlight = legs.every((leg) => leg.mode === 'flight');
  const oneWay = legs.reduce((sum, leg) => sum + leg.km, 0);
  const km = journey.isRoundTrip ? oneWay * 2 : oneWay;
  const details = [
    formatJourneyDate(journey, 'long'),
    `${formatKm(km)} km`,
    `${legs.length} ${legs.length === 1 ? 'leg' : 'legs'}${journey.isRoundTrip ? ', return' : ''}`,
  ].filter(Boolean);

  return (
    <section className="relative min-h-[25rem] overflow-hidden bg-[#f7c9b0] text-[#5a1c38] p-5 flex flex-col">
      <PosterCanvas draw={draw} prepare={prepare} className="absolute inset-0 w-full h-full" />
      <div className="relative">
        <p className="text-[15px] font-medium">
          {isUpcoming ? 'Next' : 'Last'} {isFlight ? 'flight' : 'trip'},{' '}
          {relativeDay(days, isUpcoming)}
        </p>
        <h3 className="font-display text-[1.75rem] leading-[1.05] mt-1 line-clamp-2">
          {tripTitle(legs) || journeyRouteLabel(journey) || 'No route'}
        </h3>
        <p className="text-[15px] mt-1">{details.join(', ')}</p>
      </div>
      <button
        type="button"
        onClick={() => focusJourney(journey.id)}
        className="relative mt-auto self-start min-h-11 px-5 rounded-full bg-[#fffaf1] text-[#5a1c38] text-[15px] font-bold hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#5a1c38]"
      >
        {isUpcoming ? 'See it on the map' : 'Watch it on the map'}
      </button>
    </section>
  );
}

export default TripPoster;
