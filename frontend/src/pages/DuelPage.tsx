import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ComposableMap, ZoomableGroup } from 'react-simple-maps';
import {
  useGetDuelQuery,
  useGetPublicMapQuery,
  useGetShareStatusQuery,
  useSaveDuelMutation,
  type PublicMap,
} from '../features/share/shareApi';
import { useAuth } from '../features/auth/authApi';
import SatelliteShell from '../components/Layout/SatelliteShell';
import CountriesLayer from '../components/TravelMap/CountriesLayer';
import { useMapViewport } from '../components/TravelMap/useMapViewport';
import { useMapColors } from '../theme/mapColors';
import { useToast } from '../components/Toast/ToastProvider';
import type { CountryDisplayInfo } from '../components/TravelMap/countryColors';
import CountryFlag from '../components/ui/CountryFlag';
import type { Alpha2, Alpha3 } from '../types';

/*
  The duel: two public maps on one canvas, a scoreline, and - behind a
  sign-in gate - the two lists that actually fuel rivalry. The gate is a
  conversion surface, not security: both maps are public via their own
  share links, so the composite cannot be more secret than its parts
  (decision 2026-08-13: tease publicly, gate the depth).

  Color language reuses the map's own visit palette rather than inventing
  one: YOU paint as visited-terracotta, THEY paint as transit-green, BOTH
  as the high-contrast home tone. The legend relabels them honestly.
*/

function ScoreTile({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-surface rounded-lg px-4 py-3 border border-line text-center">
      <div className="font-display text-2xl text-ink tabular-nums">
        {value}
      </div>
      <div className="text-xs sm:text-sm">{label}</div>
    </div>
  );
}

/** /duel/:tokenA - the challenge landing: their map, your move. */
function ChallengeLanding({ token }: { token: string }) {
  const navigate = useNavigate();
  const { user, isGuest } = useAuth();
  const { data: map, isLoading, isError } = useGetPublicMapQuery(token);
  const { data: shareStatus } = useGetShareStatusQuery(undefined, {
    skip: !user || isGuest,
  });

  /*
    Straight into the duel when the visitor is already equipped (owner
    ask, 2026-08-21): a challenge arriving from WhatsApp should open the
    fight, not a page asking you to press one more button. Everyone else
    still gets the landing, which is the part that converts - signed out
    it invites you to make a map, signed in without sharing it says how
    to turn sharing on.

    replace: the landing is a doorway, so Back should return to whatever
    the link was opened from rather than bouncing through it again. And
    never self-duel: opening your own challenge link is how you check
    what your friends will see.
  */
  const myToken = shareStatus?.shareToken;
  const canAutoJoin = Boolean(map && myToken && myToken !== token);
  useEffect(() => {
    if (!canAutoJoin) return;
    navigate(`/duel/${token}/${myToken}`, { replace: true });
  }, [canAutoJoin, navigate, token, myToken]);

  if (isLoading) return <PageShell>Loading the challenge…</PageShell>;
  if (isError || !map)
    return (
      <PageShell>
        <div className="max-w-sm mx-auto text-center py-16">
          <h1 className="font-display text-2xl text-ink mb-2">
            This challenge is over
          </h1>
          <p className="text-ink-muted">
            The link may have been turned off, or it was never valid.
          </p>
        </div>
      </PageShell>
    );

  const name = map.displayName;

  return (
    <PageShell>
      <div className="max-w-xl mx-auto text-center space-y-4 rounded-2xl bg-[#5a1c38] text-[#fbdcc9] px-5 py-10">
        <h1 className="font-display text-4xl leading-tight text-white">
          {name} challenges you to a map duel
        </h1>
        <p className="font-display text-7xl leading-none text-white tabular-nums">
          {map.stats.countriesVisited} <span className="text-[#e39ab5]">–</span>{' '}
          <span className="text-[#e39ab5]">?</span>
        </p>
        <p className="text-sm">
          {map.stats.countriesVisited} countries ·{' '}
          {Math.round(map.stats.distanceKm).toLocaleString()} km flown ·{' '}
          {map.stats.worldPercent}% of the world
        </p>
        {myToken ? (
          <button
            type="button"
            onClick={() => navigate(`/duel/${token}/${myToken}`)}
            className="inline-flex items-center justify-center min-h-11 px-6 rounded-full bg-[#fffaf1] text-[#5a1c38] font-bold hover:bg-white"
          >
            Add my map - let's duel
          </button>
        ) : user && !isGuest ? (
          <p className="text-sm">
            Turn on sharing (Share panel → Public link) to join the duel with
            your own map.
          </p>
        ) : (
          <Link
            to="/register?ref=duel"
            className="inline-flex items-center justify-center min-h-11 px-6 rounded-full bg-[#fffaf1] text-[#5a1c38] font-bold hover:bg-white"
          >
            Make your map to fight back
          </Link>
        )}
        <p>
          <Link
            to={`/s/${token}`}
            className="text-sm text-white underline font-medium"
          >
            Just look at {name}'s map instead
          </Link>
        </p>
      </div>
    </PageShell>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    /* SatelliteShell (2026-08-14 coherence pass): a session gets the real
       app header, strangers the shared slim one - this page's hand-rolled
       mini-header retired with it. Scrolling stays owned here via the
       shell (the app body is overflow:hidden). */
    <SatelliteShell
      anonymousAction={
        <Link
          to="/register?ref=duel"
          className="inline-flex items-center min-h-11 px-3 sm:px-4 rounded-lg bg-[#f6a06b] text-[#2a1405] text-sm font-bold hover:brightness-105"
        >
          Make your own map
        </Link>
      }
    >
      <main className="p-4 sm:p-6">{children}</main>
    </SatelliteShell>
  );
}

function DuelPage() {
  const { tokenA = '', tokenB } = useParams();
  const { user, isGuest } = useAuth();
  const { showToast } = useToast();
  const isSignedIn = Boolean(user) && !isGuest;

  const {
    data: duel,
    isLoading,
    isError,
  } = useGetDuelQuery(
    { a: tokenA, b: tokenB ?? '' },
    { skip: !tokenA || !tokenB },
  );
  const { data: shareStatus } = useGetShareStatusQuery(undefined, {
    skip: !isSignedIn,
  });
  const [saveDuel] = useSaveDuelMutation();

  const { map: colors } = useMapColors();
  const { ref: mapBoxRef, viewport } = useMapViewport<HTMLDivElement>();
  const { width, height, scale } = viewport;

  const isVisitedType = (t: string) =>
    t === 'trip' || t === 'home' || t === 'lived';

  const merged = useMemo(() => {
    const display = new Map<string, CountryDisplayInfo>();
    const empty = {
      display,
      listA: [] as { name: string; iso2: Alpha2; shared: boolean }[],
      listB: [] as { name: string; iso2: Alpha2; shared: boolean }[],
      onlyACount: 0,
      onlyBCount: 0,
    };
    if (!duel) return empty;
    const paint = (iso: Alpha3, bucket: 'trip' | 'transit' | 'home') =>
      display.set(iso, {
        isoCode: iso,
        visitType: bucket,
        isHome: bucket === 'home',
        hasFlights: false,
        visit: null,
      });
    const aSet = new Map(
      duel.a.countries.filter((c) => isVisitedType(c.visitType)).map((c) => [c.isoCode, c]),
    );
    const bSet = new Map(
      duel.b.countries.filter((c) => isVisitedType(c.visitType)).map((c) => [c.isoCode, c]),
    );
    /*
      Full roster per side, exclusives first (the rivalry), shared after
      (the common ground). A country both have paints as 'home' - the map's
      highest-contrast tone - and repeats in both columns marked shared.
    */
    const listA: { name: string; iso2: Alpha2; shared: boolean }[] = [];
    const listB: { name: string; iso2: Alpha2; shared: boolean }[] = [];
    for (const [iso, c] of aSet) {
      const shared = bSet.has(iso);
      paint(iso, shared ? 'home' : 'trip');
      listA.push({ name: c.name, iso2: c.isoCode2, shared });
    }
    for (const [iso, c] of bSet) {
      const shared = aSet.has(iso);
      if (!shared) paint(iso, 'transit');
      listB.push({ name: c.name, iso2: c.isoCode2, shared });
    }
    const order = (
      x: { name: string; shared: boolean },
      y: { name: string; shared: boolean },
    ) => Number(x.shared) - Number(y.shared) || x.name.localeCompare(y.name);
    listA.sort(order);
    listB.sort(order);
    return {
      display,
      listA,
      listB,
      onlyACount: listA.filter((c) => !c.shared).length,
      onlyBCount: listB.filter((c) => !c.shared).length,
    };
  }, [duel]);

  if (!tokenB) return <ChallengeLanding token={tokenA} />;
  if (isLoading) return <PageShell>Setting up the duel…</PageShell>;
  if (isError || !duel)
    return (
      <PageShell>
        One of these maps is no longer shared - the duel is off.
      </PageShell>
    );

  const { a, b } = duel;
  const countScore = (m: PublicMap) => m.stats.countriesVisited;
  const myToken = shareStatus?.shareToken ?? null;
  const opponentToken =
    myToken === a.token ? b.token : myToken === b.token ? a.token : null;

  const handleSave = async () => {
    if (!opponentToken) return;
    try {
      await saveDuel(opponentToken).unwrap();
      showToast('Duel saved - find it in your Share panel', {
        tone: 'success',
      });
    } catch {
      showToast('Could not save this duel', { tone: 'error' });
    }
  };

  return (
    <PageShell>
      <div className="max-w-4xl mx-auto space-y-4">
        {/* The scoreline */}
        <div className="text-center rounded-2xl bg-[#5a1c38] text-[#fbdcc9] px-5 py-7">
          <h1 className="font-display text-3xl sm:text-5xl leading-tight text-white">
            {a.displayName}{' '}
            <span className="tabular-nums whitespace-nowrap">
              {countScore(a)} – {countScore(b)}
            </span>{' '}
            {b.displayName}
          </h1>
          <p className="text-sm mt-2">
            countries visited · myContrail duel
          </p>
        </div>

        {/* Both maps, one canvas */}
        <div
          ref={mapBoxRef}
          className="aspect-[16/10] bg-surface rounded-2xl border border-line overflow-hidden"
        >
          {width > 0 && (
            <ComposableMap
              width={width}
              height={height}
              projectionConfig={{ scale }}
              style={{ width: '100%', height: '100%', background: colors.ocean }}
            >
              <ZoomableGroup minZoom={1} maxZoom={8}>
                <CountriesLayer
                  countryDisplayMap={merged.display}
                  showVisitColors
                />
              </ZoomableGroup>
            </ComposableMap>
          )}
        </div>

        {/* Legend, relabeled for the duel */}
        <div className="flex justify-center gap-4 text-xs text-ink-muted">
          {[
            { label: `Only ${a.displayName}`, color: colors.visited },
            { label: `Only ${b.displayName}`, color: colors.transit },
            { label: 'Both', color: colors.home },
          ].map(({ label, color }) => (
            <span key={label} className="flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-sm inline-block ring-1 ring-ink/25"
                style={{ background: color }}
              />
              {label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <ScoreTile value={String(countScore(a))} label={`${a.displayName} · countries`} />
          <ScoreTile value={String(countScore(b))} label={`${b.displayName} · countries`} />
          <ScoreTile
            value={`${Math.round(a.stats.distanceKm).toLocaleString()} km`}
            label={`${a.displayName} · flown`}
          />
          <ScoreTile
            value={`${Math.round(b.stats.distanceKm).toLocaleString()} km`}
            label={`${b.displayName} · flown`}
          />
        </div>

        {/* The rivalry fuel - signed-in only (the catchy part is the carrot).
            Two full rosters, exclusives first and bold, shared muted with a
            "both" dot: repeats across players are common ground, not noise. */}
        {isSignedIn ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {(
              [
                {
                  name: a.displayName,
                  list: merged.listA,
                  only: merged.onlyACount,
                  color: colors.visited,
                },
                {
                  name: b.displayName,
                  list: merged.listB,
                  only: merged.onlyBCount,
                  color: colors.transit,
                },
              ] as const
            ).map(({ name, list, only, color }) => (
              <div
                key={name}
                className="bg-surface rounded-xl border border-line p-4"
              >
                <p className="font-display text-lg text-ink mb-2">
                  {name}'s {list.length}{' '}
                  {list.length === 1 ? 'country' : 'countries'}
                  <span className="font-sans text-sm text-ink-muted">
                    {' '}
                    · {only} exclusive
                  </span>
                </p>
                <ul className="text-xs leading-relaxed columns-2 gap-4">
                  {list.map((country) => (
                    <li
                      key={country.name}
                      className={
                        country.shared
                          ? 'text-ink-subtle'
                          : 'text-ink font-medium'
                      }
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-sm mr-1.5 align-baseline ring-1 ring-ink/25"
                        style={{
                          background: country.shared ? colors.home : color,
                        }}
                      />
                      <CountryFlag iso2={country.iso2} className="mr-1 align-baseline" />
                      {country.name}
                    </li>
                  ))}
                  {list.length === 0 && <li className="text-ink-subtle">None yet</li>}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-surface rounded-xl border border-line p-5 text-center space-y-2">
            <p className="font-display text-lg text-ink">
              Who has what the other doesn't?
            </p>
            <p className="text-xs text-ink-muted">
              Sign in to see the {merged.onlyACount + merged.onlyBCount}{' '}
              countries separating these two maps.
            </p>
            <Link
              to="/register?ref=duel"
              className="inline-flex items-center justify-center min-h-10 px-5 rounded-xl bg-brand-600 text-white text-sm font-medium hover:brightness-110"
            >
              Make your own map
            </Link>
          </div>
        )}

        {opponentToken && (
          <div className="text-center">
            <button
              type="button"
              onClick={handleSave}
              className="min-h-10 px-4 rounded-lg text-sm font-medium text-brand-text hover:text-brand-700 underline"
            >
              Save this duel
            </button>
          </div>
        )}
      </div>
    </PageShell>
  );
}

export default DuelPage;
