import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useGetShareStatusQuery,
  useEnableShareMutation,
  useDisableShareMutation,
  useUploadShareCardMutation,
} from './shareApi';
import { useToast } from '../../components/Toast/ToastProvider';
import { useGetCountriesQuery, useGetHomeCountryQuery, useGetVisitsQuery } from '../visits/visitsApi';
import { useGetFlightsQuery } from '../flights/flightsApi';
import { useAuth, useResendVerificationMutation } from '../auth/authApi';
import { track } from '../../lib/analytics';
import { buildPeriodStory, listPeriods } from './studio/buildStory';
import { createFilm } from './studio/film';
import { availablePosters, renderPosterCanvas } from './studio/posters';
import { placesOf } from './studio/places';
import { previewPng } from './studio/pngBlob';
import FilmView from './studio/FilmView';
import PosterView from './studio/PosterView';
import ChipRow from './studio/ChipRow';
import Segmented from './studio/Segmented';
import type { PosterFormat, PosterId } from './studio/types';

const POSTER_LABELS: Record<PosterId, string> = {
  orbit: 'Orbit',
  contrails: 'Contrails',
  collection: 'Collection',
  departures: 'Departures',
  places: 'Places',
  trip: 'One trip',
};

function SharePanel() {
  const [period, setPeriod] = useState<string | null>(null);
  const [view, setView] = useState<'poster' | 'film'>('poster');
  const [poster, setPoster] = useState<PosterId>('orbit');
  const [format, setFormat] = useState<PosterFormat>('post');
  const [placeId, setPlaceId] = useState<string | null>(null);

  const { user, isGuest } = useAuth();
  const { showToast } = useToast();
  const { data: visits, isLoading: visitsLoading } = useGetVisitsQuery();
  const { data: countries, isLoading: countriesLoading } = useGetCountriesQuery();
  const { data: journeys, isLoading: journeysLoading } = useGetFlightsQuery();
  const { data: home, isLoading: homeLoading } = useGetHomeCountryQuery();
  const isLoadingData = visitsLoading || countriesLoading || journeysLoading || homeLoading;
  const { data: shareStatus } = useGetShareStatusQuery(undefined, {
    skip: isGuest,
  });
  const [enableShare, { isLoading: isEnabling }] = useEnableShareMutation();
  const [disableShare, { isLoading: isDisabling }] = useDisableShareMutation();
  const [uploadShareCard] = useUploadShareCardMutation();
  const [resendVerification, { isLoading: isResending }] =
    useResendVerificationMutation();
  // One send per panel visit - the server throttles too, but the button
  // saying "sent" beats a throttle error.
  const [resendDone, setResendDone] = useState(false);

  const handleResendVerification = async () => {
    try {
      await resendVerification().unwrap();
      setResendDone(true);
      showToast('Verification email sent', { tone: 'success' });
    } catch {
      showToast('Could not send the email - try again in a minute', {
        tone: 'error',
      });
    }
  };

  const input = useMemo(
    () => ({
      journeys: journeys ?? [],
      countries: countries ?? [],
      visits: visits ?? [],
      homeIso2: home?.country?.isoCode2 ?? null,
    }),
    [journeys, countries, visits, home],
  );
  const periods = useMemo(() => listPeriods(input), [input]);
  // The chosen year can vanish when its last trip is deleted.
  const activePeriod = periods.find((p) => p.key === period)?.key ?? periods[0]?.key ?? 'all';
  const story = useMemo(() => buildPeriodStory(input, activePeriod), [input, activePeriod]);
  const styles = useMemo(() => availablePosters(story), [story]);
  const activePoster = styles.includes(poster) ? poster : (styles[0] ?? 'orbit');
  const places = useMemo(() => placesOf(story), [story]);
  // The chosen place may not be part of the next year picked.
  const activePlace = places.find((p) => p.id === placeId)?.id ?? places[0]?.id;
  const canFilm = story.trips.length > 0;
  const activeView = canFilm ? view : 'poster';

  const hasSomethingToShow =
    periods.some((p) => p.key !== 'all') || story.countries.length > 0 || story.trips.length > 0;
  const headline = `${story.countries.length} ${
    story.countries.length === 1 ? 'country' : 'countries'
  } ${story.period}`;

  const token = shareStatus?.shareToken ?? null;
  const shareUrl = token ? `${window.location.origin}/s/${token}` : null;

  const render = useCallback(
    () => renderPosterCanvas(activePoster, story, format, activePlace),
    [activePoster, story, format, activePlace],
  );
  const load = useCallback(() => createFilm(story), [story]);

  /*
    The public link's preview is the poster last looked at. It is always the
    4:5 one, because link previews crop a tall picture. Best effort: when it
    fails, the preview just stays one poster behind.
  */
  const drawnRef = useRef<HTMLCanvasElement | null>(null);
  const uploadPreview = useCallback(async () => {
    try {
      const canvas =
        drawnRef.current ?? (await renderPosterCanvas(activePoster, story, 'post', activePlace));
      await uploadShareCard(await previewPng(canvas));
    } catch {
      /* see above */
    }
  }, [activePoster, story, activePlace, uploadShareCard]);
  useEffect(() => {
    drawnRef.current = null;
  }, [render]);
  const handleDrawn = (canvas: HTMLCanvasElement) => {
    drawnRef.current = format === 'post' ? canvas : null;
    if (token) void uploadPreview();
  };

  const handleToggleLink = async () => {
    try {
      if (token) {
        await disableShare().unwrap();
        track('share_action', { kind: 'link_disabled' });
        showToast('Sharing turned off. Existing links no longer work.', {
          tone: 'success',
        });
      } else {
        const result = await enableShare().unwrap();
        track('share_action', { kind: 'link_created' });
        // The link is live from this moment, so give its preview a picture.
        void uploadPreview();
        await navigator.clipboard
          ?.writeText(`${window.location.origin}/s/${result.shareToken}`)
          .catch(() => undefined);
        showToast('Share link created and copied', { tone: 'success' });
      }
    } catch {
      showToast('Could not change your sharing setting', { tone: 'error' });
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      track('share_action', { kind: 'link_copied' });
      showToast('Share link copied', { tone: 'success' });
    } catch {
      // Clipboard is blocked over plain http on a LAN address; show the link
      // so it can still be copied by hand.
      showToast(shareUrl, { durationMs: 15000 });
    }
  };

  if (isLoadingData) {
    return (
      <div className="max-w-md mx-auto">
        <div className="aspect-[4/5] rounded-2xl bg-surface-sunken animate-pulse" />
      </div>
    );
  }

  if (!hasSomethingToShow) {
    return (
      <div className="max-w-md mx-auto bg-surface border border-line rounded-2xl px-6 py-12 text-center shadow-sm">
        <h3 className="font-display text-xl text-ink">Nothing to share yet</h3>
        <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">
          Mark a country on the map or log a flight, and your poster appears
          here ready to post.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-md mx-auto [--share-chrome:27.5rem] lg:[--share-chrome:24.5rem]">
      {canFilm && (
        <Segmented
          label="What to share"
          value={activeView}
          onChange={setView}
          options={[
            { value: 'poster', label: 'Poster' },
            { value: 'film', label: 'Film' },
          ]}
        />
      )}

      {periods.length > 1 && (
        <ChipRow
          label="Which year"
          value={activePeriod}
          options={periods.map((p) => ({ value: p.key, label: p.label }))}
          onChange={setPeriod}
        />
      )}

      {activeView === 'film' ? (
        <FilmView
          load={load}
          style="year-film"
          label={`Film of ${story.title}: ${headline}`}
          filename={`contrail-${activePeriod}`}
          shareTitle="myContrail film"
          shareText={headline}
        />
      ) : (
        <>
          <PosterView
            render={render}
            style={activePoster}
            tall={format === 'story'}
            alt={`${POSTER_LABELS[activePoster]} poster: ${headline}`}
            filename={`contrail-${activePeriod}-${activePoster === 'places' ? activePlace?.toLowerCase().replace(/\s+/g, '-') : activePoster}.png`}
            shareTitle="myContrail map"
            shareText={headline}
            onDrawn={handleDrawn}
          />
          <ChipRow
            label="Poster style"
            value={activePoster}
            options={styles.map((id) => ({ value: id, label: POSTER_LABELS[id] }))}
            onChange={setPoster}
          />
          {activePoster === 'places' && places.length > 1 && (
            <ChipRow
              label="Which place"
              value={activePlace ?? ''}
              options={places.map((p) => ({ value: p.id, label: p.name }))}
              onChange={setPlaceId}
            />
          )}
          <Segmented
            label="Shape"
            value={format}
            onChange={setFormat}
            options={[
              { value: 'post', label: 'Post' },
              { value: 'story', label: 'Story' },
            ]}
          />
        </>
      )}

      {/*
        The image is free for everyone - it is how the app spreads. The public
        link needs an account, because it has to live at a URL that outlives
        the browser it was made in.
      */}
      <div className="bg-surface border border-line rounded-2xl p-4 shadow-sm">
        <p className="text-sm font-semibold text-ink">Public link</p>

        {isGuest ? (
          <>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              A free account gives your map its own web address, so people can
              open it instead of looking at a screenshot.
            </p>
            <Link
              to="/register"
              className="mt-3 flex items-center justify-center w-full min-h-11 rounded-xl bg-brand-600 text-white text-sm font-medium hover:brightness-110"
            >
              Create free account
            </Link>
          </>
        ) : !user?.emailVerified ? (
          <>
            {/* Server enforces this too (403 EMAIL_UNVERIFIED); the panel
                just explains it before the button can fail. */}
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              Verify your email first - it proves the account is a person, and
              it's what keeps the public-map space free of throwaway spam.
            </p>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={isResending || resendDone}
              className="mt-3 flex items-center justify-center w-full min-h-11 rounded-xl bg-brand-600 text-white text-sm font-medium hover:brightness-110 disabled:opacity-50"
            >
              {resendDone
                ? 'Sent - check your inbox'
                : isResending
                  ? 'Sending…'
                  : `Email a verify link to ${user?.email ?? 'you'}`}
            </button>
          </>
        ) : (
          <>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              {token
                ? 'Anyone with the link can see your map. Your notes are never shared.'
                : 'Off. Create a link to show your map to other people.'}
            </p>

            {shareUrl && (
              <>
                <div className="mt-3 flex items-center gap-1">
                  <input
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 min-h-10 px-2 text-xs border border-line rounded-lg bg-surface-sunken text-ink-muted"
                    aria-label="Public share link"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex-shrink-0 min-h-10 px-3 text-xs font-medium text-brand-700 hover:bg-brand-50 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                  >
                    Copy
                  </button>
                </div>

                {/*
                  Web share intents. Instagram is deliberately absent: it has
                  no web intent, and the native sheet behind the Share button
                  above already reaches it with the image itself.
                */}
                <div className="mt-2 flex gap-2">
                  {[
                    {
                      label: 'X',
                      href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(headline)}`,
                    },
                    {
                      label: 'Facebook',
                      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
                    },
                    {
                      label: 'WhatsApp',
                      href: `https://wa.me/?text=${encodeURIComponent(`${headline} ${shareUrl}`)}`,
                    },
                  ].map((intent) => (
                    <button
                      key={intent.label}
                      type="button"
                      onClick={() => {
                        track('share_action', {
                          kind: `intent_${intent.label.toLowerCase()}`,
                        });
                        window.open(intent.href, '_blank', 'noopener,noreferrer');
                      }}
                      className="flex-1 min-h-10 px-2 rounded-xl border border-line bg-surface text-xs font-medium text-ink hover:bg-surface-sunken
                        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      {intent.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              type="button"
              onClick={handleToggleLink}
              disabled={isEnabling || isDisabling}
              className={`mt-3 w-full min-h-11 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 ${
                token
                  ? 'text-danger hover:bg-danger-soft'
                  : 'bg-brand-600 text-white hover:brightness-110'
              }`}
            >
              {isEnabling || isDisabling
                ? 'Saving…'
                : token
                  ? 'Turn off sharing'
                  : 'Create share link'}
            </button>
          </>
        )}
      </div>

      {/* Duels moved to the Play section (2026-08-21): buried at the
          bottom here and hidden outright without a share link, they were
          effectively undiscoverable. */}

      {user?.displayName && (
        <p className="text-xs text-ink-subtle text-center">
          Shared as {user.displayName}
        </p>
      )}
    </div>
  );
}

export default SharePanel;
