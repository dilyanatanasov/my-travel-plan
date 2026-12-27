import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '../../store/store';
import type { Country, Visit } from '../../types';
import { useToast } from '../../components/Toast/ToastProvider';
import {
  undoVisitWrite,
  writeVisit,
  type VisitChange,
  type VisitUndo,
} from './visitWrites';

/**
 * Editing countries, for the map and the Countries section alike.
 *
 * Every edit shows at once and returns what it takes to undo it. A refused
 * write puts the map back and says so; it never fails in silence.
 */
export function useVisitActions() {
  const dispatch = useDispatch<AppDispatch>();
  const { showToast } = useToast();

  /** Add a country or change it. An empty change means plain "Visited". */
  const changeCountry = useCallback(
    (country: Country, change: VisitChange): VisitUndo => {
      const { undo, saved } = dispatch(writeVisit(country, change));
      void saved.then((ok) => {
        if (!ok) showToast(`Could not save ${country.name}`, { tone: 'error' });
      });
      return undo;
    },
    [dispatch, showToast],
  );

  const undoChange = useCallback(
    async (undo: VisitUndo) => {
      if (!(await dispatch(undoVisitWrite(undo)))) {
        showToast(`Could not undo ${undo.country.name}`, { tone: 'error' });
      }
    },
    [dispatch, showToast],
  );

  /** Remove a visit with its date and notes, offering all of it back. */
  const removeVisitWithUndo = useCallback(
    async (visit: Visit) => {
      const name = visit.country.name;
      const { undo, saved } = dispatch(writeVisit(visit.country, null));
      showToast(`Removed ${name}`, {
        key: `visit-${visit.countryId}`,
        action: { label: 'Undo', onAction: () => undoChange(undo) },
      });
      if (!(await saved)) {
        showToast(`Could not remove ${name}`, {
          tone: 'error',
          key: `visit-${visit.countryId}`,
        });
      }
    },
    [dispatch, showToast, undoChange],
  );

  return { changeCountry, undoChange, removeVisitWithUndo };
}

export type VisitActions = ReturnType<typeof useVisitActions>;
