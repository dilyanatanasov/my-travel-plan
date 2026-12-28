import ChipRow from './studio/ChipRow';
import { placesOf } from './studio/places';
import { journeyTitle } from '../poster/tripWords';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { FlightJourney } from '../../types';
import MapExportCanvas from '../../components/TravelMap/MapExportCanvas';
import { findExportSvg, renderTripTicket, TRIP_SVG_ID } from '../../utils/shareCard';
import { useAuth } from '../auth/authApi';
import { useGetLegPhotoIdsQuery } from '../flights/flightsApi';
import { useGetCountriesQuery, useGetHomeCountryQuery } from '../visits/visitsApi';
import { legEndpoints, legMode } from '../../components/FlightMap/routeUtils';
import { ensureTerrainWaypoints, modeMedium } from '../../lib/terrainRoute';
import { formatJourneyDate } from '../../utils/journeyDate';
import { buildTripStory } from './studio/buildStory';
import { createFilm } from './studio/film';
import { loadStopPhotos } from './studio/stopPhotos';
import { renderPosterCanvas } from './studio/posters';
import FilmView from './studio/FilmView';
import PosterView from './studio/PosterView';
import Segmented from './studio/Segmented';
import { ShareStudioError } from './studio/types';

type View = 'poster' | 'pass' | 'film';
/** The poster of the route itself, next to those of the places on it. */
const ROUTE = 'route';

/** Land routes bend round coasts and mountains; wait for them, but not forever. */
const ROUTE_WAIT_MS = 15_000;

async function plotLandRoutes(journey: FlightJourney): Promise<void> {
  const routes = (journey.legs ?? []).map((leg) => {
    const medium = modeMedium(legMode(leg));
    const ends = legEndpoints(leg);
    if (!medium || !ends) return null;
    return ensureTerrainWaypoints(
      [Number(ends.departure.longitude), Number(ends.departure.latitude)],
      [Number(ends.arrival.longitude), Number(ends.arrival.latitude)],
      medium,
    );
  });
  await Promise.race([
    Promise.allSettled(routes),
    new Promise((resolve) => setTimeout(resolve, ROUTE_WAIT_MS)),
  ]);
}

/**
 * One journey as a poster, a boarding pass or a film.
 *
 * Everything is made in the browser and goes where the user sends it, so
 * sharing a trip creates no public address. Opened from the Journeys list and
 * from the map's selected-journey card.
 */
function TripShareDialog({
  journey,
  onClose,
}: {
  journey: FlightJourney;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [view, setView] = useState<View>('poster');
  const { data: photoIds, isLoading: photosLoading } = useGetLegPhotoIdsQuery();
  const { data: countries } = useGetCountriesQuery();
  const { data: home, isLoading: homeLoading } = useGetHomeCountryQuery();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isReady = Boolean(countries) && !homeLoading && !photosLoading;
  const story = useMemo(
    () => buildTripStory(journey, countries ?? [], home?.country?.isoCode2 ?? null),
    [journey, countries, home],
  );
  const { codes, stops } = useMemo(() => {
    const route: { code: string; name: string }[] = [];
    for (const trip of story.trips) {
      for (const leg of trip.legs) {
        for (const place of [leg.from, leg.to]) {
          if (route[route.length - 1]?.name === place.name) continue;
          route.push({ code: place.code ?? place.name, name: place.name });
        }
      }
    }
    return { codes: route.map((s) => s.code), stops: route.map((s) => s.name) };
  }, [story]);
  const routeName = stops.join(' to ');
  const places = useMemo(() => placesOf(story), [story]);
  const [design, setDesign] = useState<string>(ROUTE);

  const renderPoster = useCallback(async () => {
    await plotLandRoutes(journey);
    return design === ROUTE
      ? renderPosterCanvas('trip', story, 'post')
      : renderPosterCanvas('places', story, 'post', design);
  }, [journey, story, design]);

  const renderPass = useCallback(async () => {
    const svg = await findExportSvg(TRIP_SVG_ID);
    if (!svg) throw new ShareStudioError('The map is still loading - try again in a moment');
    const legs = story.trips.flatMap((trip) => trip.legs);
    return renderTripTicket(svg, {
      routeCodes: codes,
      dateLabel: formatJourneyDate(journey),
      flights: legs.length,
      km: legs.reduce((sum, leg) => sum + leg.km, 0),
      passenger: user?.displayName ?? null,
    });
  }, [journey, story, codes, user?.displayName]);

  const loadFilm = useCallback(async () => {
    const withPhotos = new Set(photoIds?.legIds ?? []);
    const [photos] = await Promise.all([
      loadStopPhotos((journey.legs ?? []).map((leg) => leg.id).filter((id) => withPhotos.has(id))),
      plotLandRoutes(journey),
    ]);
    return createFilm(story, { photos });
  }, [journey, story, photoIds]);

  const filename = `contrail-trip-${codes[0] ?? 'trip'}-${codes[codes.length - 1] ?? ''}`;

  /*
    Portalled to <body>: inside the phone sheet, whose CSS transform makes
    position:fixed anchor to the sheet, the overlay stopped short of the top.
  */
  return createPortal(
    <div
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label="Share this trip"
    >
      <div className="flex min-h-full items-center justify-center p-4" onClick={onClose}>
        {/* Off-screen map for the boarding pass, framed on this journey. */}
        {view === 'pass' && (
          <MapExportCanvas theme="light" journey={journey} svgId={TRIP_SVG_ID} />
        )}

        <div
          className="w-full max-w-sm bg-surface rounded-2xl shadow-2xl p-4 space-y-3 [--share-chrome:20.5rem]"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-xl leading-tight text-ink line-clamp-2">{journeyTitle(journey) || routeName}</p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex-shrink-0 flex h-11 w-11 items-center justify-center text-ink-subtle hover:text-ink rounded-lg hover:bg-surface-sunken
                focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <Segmented
            label="What to share"
            value={view}
            onChange={setView}
            options={[
              { value: 'poster', label: 'Poster' },
              { value: 'pass', label: 'Pass' },
              { value: 'film', label: 'Film' },
            ]}
          />

          {!isReady ? (
            <div className="aspect-[4/5] rounded-2xl bg-surface-sunken animate-pulse" />
          ) : view === 'film' ? (
            <FilmView
              load={loadFilm}
              style="trip-film"
              label={`Film of the trip from ${routeName}`}
              filename={filename}
              shareTitle="myContrail trip"
              shareText={routeName}
            />
          ) : (
            <PosterView
              key={view}
              render={view === 'pass' ? renderPass : renderPoster}
              style={view === 'pass' ? 'trip' : 'trip-poster'}
              tall={false}
              alt={`${view === 'pass' ? 'Boarding pass' : 'Poster'} for ${routeName}`}
              filename={`${filename}.png`}
              shareTitle="myContrail trip"
              shareText={routeName}
            />
          )}
          {isReady && view === 'poster' && places.length > 0 && (
            <ChipRow
              label="Poster design"
              value={design}
              options={[
                { value: ROUTE, label: 'Route' },
                ...places.map((p) => ({ value: p.id, label: p.name })),
              ]}
              onChange={setDesign}
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default TripShareDialog;
