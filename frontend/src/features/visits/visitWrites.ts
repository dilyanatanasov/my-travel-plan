import type { Country, Visit, VisitType } from '../../types';
import type { AppDispatch, RootState } from '../../store/store';
import { visitsApi } from './visitsApi';
import { enqueueVisitWrite } from './visitWriteQueue';

export interface VisitChange {
  visitType?: VisitType;
  /** Date only, YYYY-MM-DD; null clears it. */
  visitedAt?: string | null;
  notes?: string | null;
}

/** Everything needed to take one edit back. */
export interface VisitUndo {
  country: Country;
  /** The visit as it was; null when the country was not on the map. */
  before: Visit | null;
  /** The country that stopped being home because this one became it. */
  previousHome: Visit | null;
}

interface VisitWrite {
  undo: VisitUndo;
  /** Resolves false when the server refused and the map was put back. */
  saved: Promise<boolean>;
}

type Thunk<T> = (dispatch: AppDispatch, getState: () => RootState) => T;

/** Server ids of visits that were on screen before the server had made them. */
const createdIds = new Map<number, number>();
/** The newest edit per country: only that one may roll the map back. */
const latestWrite = new Map<number, symbol>();

const selectVisits = visitsApi.endpoints.getVisits.select();

const patchVisits =
  (recipe: (draft: Visit[]) => void): Thunk<void> =>
  (dispatch) => {
    dispatch(visitsApi.util.updateQueryData('getVisits', undefined, recipe));
  };

/** Put a country back exactly as it was (or take it off the map). */
const showAs = (countryId: number, visit: Visit | null) =>
  patchVisits((draft) => {
    const index = draft.findIndex((v) => v.countryId === countryId);
    if (index >= 0) draft.splice(index, 1);
    if (visit) draft.splice(index >= 0 ? index : 0, 0, visit);
  });

function placeholder(country: Country): Visit {
  const now = new Date().toISOString();
  return {
    // Negative until the server answers with the real one.
    id: -country.id,
    countryId: country.id,
    country,
    visitedAt: null,
    notes: null,
    visitType: 'trip',
    source: 'manual',
    flightJourneyId: null,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Change one country: on the map now, on the server in turn.
 * `change: null` takes it off the map.
 */
export const writeVisit =
  (country: Country, change: VisitChange | null): Thunk<VisitWrite> =>
  (dispatch, getState) => {
    const cached = selectVisits(getState());
    const visits = cached.data ?? [];
    const before = visits.find((v) => v.countryId === country.id) ?? null;
    const previousHome =
      change?.visitType === 'home'
        ? (visits.find(
            (v) => v.visitType === 'home' && v.countryId !== country.id,
          ) ?? null)
        : null;

    if (cached.data) {
      // A re-read already on its way does not know about this edit.
      dispatch(
        visitsApi.util.getRunningQueryThunk('getVisits', undefined),
      )?.abort();
      if (previousHome) {
        dispatch(
          showAs(previousHome.countryId, { ...previousHome, visitType: 'trip' }),
        );
      }
      dispatch(
        showAs(
          country.id,
          change && { ...(before ?? placeholder(country)), ...change },
        ),
      );
    } else if (cached.isError && change) {
      // Someone without an account yet has no list to add to, only a refusal.
      void dispatch(
        visitsApi.util.upsertQueryData('getVisits', undefined, [
          { ...placeholder(country), ...change },
        ]),
      );
    }

    const token = Symbol();
    latestWrite.set(country.id, token);
    const isLatest = () => latestWrite.get(country.id) === token;

    const saved = enqueueVisitWrite(async () => {
      const id =
        before && before.id > 0 ? before.id : createdIds.get(country.id);
      try {
        if (!change) {
          createdIds.delete(country.id);
          // No id means its own creation failed: nothing to take away.
          if (id) {
            await dispatch(
              visitsApi.endpoints.removeVisit.initiate(id, { track: false }),
            ).unwrap();
          }
        } else if (before && id) {
          await dispatch(
            visitsApi.endpoints.updateVisit.initiate(
              { id, data: change },
              { track: false },
            ),
          ).unwrap();
        } else {
          const created = await dispatch(
            visitsApi.endpoints.addVisit.initiate(
              { countryId: country.id, ...change },
              { track: false },
            ),
          ).unwrap();
          createdIds.set(country.id, created.id);
          dispatch(
            patchVisits((draft) => {
              const shown = draft.find((v) => v.countryId === country.id);
              if (shown) shown.id = created.id;
            }),
          );
        }
        return true;
      } catch {
        if (isLatest()) {
          // A placeholder whose creation failed was never really there.
          dispatch(showAs(country.id, before && id ? { ...before, id } : null));
          if (previousHome) {
            dispatch(showAs(previousHome.countryId, previousHome));
          }
        }
        return false;
      } finally {
        if (isLatest()) latestWrite.delete(country.id);
      }
    });

    return { undo: { country, before, previousHome }, saved };
  };

/** Take an edit back, including the home it may have displaced. */
export const undoVisitWrite =
  ({ country, before, previousHome }: VisitUndo): Thunk<Promise<boolean>> =>
  async (dispatch) => {
    const writes = [
      dispatch(
        writeVisit(
          country,
          before && {
            visitType: before.visitType || 'trip',
            visitedAt: before.visitedAt?.slice(0, 10) ?? null,
            notes: before.notes,
          },
        ),
      ),
    ];
    if (previousHome) {
      writes.push(
        dispatch(writeVisit(previousHome.country, { visitType: 'home' })),
      );
    }
    const results = await Promise.all(writes.map((write) => write.saved));
    return results.every(Boolean);
  };
