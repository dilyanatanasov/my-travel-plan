import coarseAtlasUrl from '../assets/geo/countries-110m.json?url';
import atlasUrl from '../assets/geo/countries-50m.json?url';

/**
 * The one world geography, shared by the travel map and the daily puzzle.
 *
 * 50m resolution for both (2026-08-17): the map used the 110m tier, which
 * silently drops microstates and territories - Malta, the Faroes, N. Mariana
 * Is. - so the daily puzzle could name a place the map could not draw, and
 * "mark it on your map" pointed at open ocean. One file also means one
 * fetch: the daily and the map used to download two different worlds.
 *
 * Self-hosted: the most important pixel on the site must not depend on a
 * third-party CDN. Imported as an asset so its name carries a fingerprint:
 * it can be cached forever, and a new world is a new URL. Built by scripts/build-world-atlas.mjs from
 * Natural Earth map units (2026-10-03), so the United Kingdom is drawn as
 * England, Scotland, Wales and Northern Ireland.
 */
const once = (url: string) => {
  /*
    Fetch the world once per page, not once per mount. A promise shared by
    every caller means concurrent mounts make one request, and a failure is
    not kept, so the next mount can retry.
  */
  let pending: Promise<unknown> | null = null;
  return (): Promise<unknown> => {
    pending ??= fetch(url)
      .then((response) => {
        if (!response.ok)
          throw new Error(`Geography fetch failed: ${response.status}`);
        return response.json();
      })
      .catch((error) => {
        pending = null;
        throw error;
      });
    return pending;
  };
};

export const loadWorldAtlas = once(atlasUrl);

/*
  The coarse world (2026-08-19): a seventh of the fine atlas's geometry,
  projected while the globe is in MOTION - a spinning planet needs
  frame rate, not microstates. The fine world returns the moment it
  settles.
*/
export const loadWorldAtlasCoarse = once(coarseAtlasUrl);
