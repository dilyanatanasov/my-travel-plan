import { useCallback, useMemo, useState } from 'react';
import type { Airport, Country, FlightJourney, Visit } from '../../types';
import {
  useAddFlightMutation,
  useLazyGetFlightsQuery,
  useRemoveFlightMutation,
} from '../flights/flightsApi';
import {
  useLazyGetVisitsQuery,
  useRemoveVisitMutation,
} from '../visits/visitsApi';
import { useMapFocus } from '../map/MapFocusContext';
import { useToast } from '../../components/Toast/ToastProvider';
import { countAirportVisits } from '../../components/FlightMap/routeUtils';
import { buildDateDto } from '../../utils/journeyDate';
import { track } from '../../lib/analytics';
import { composeTrip, fold, parseTrip, type TripDate } from './parseTrip';
import {
  homeAirport,
  kmBetween,
  placeName,
  repeatTrips,
  type RepeatTrip,
} from './places';
import { phraseKey, usePlaces } from './usePlaces';

/** Far below any real journey, and below the cities that pose as airports. */
const DRAFT_ID = -1_000_000;

const lonLat = (a: Airport) =>
  [Number(a.longitude), Number(a.latitude)] as [number, number];

const pad = (n?: number) => (n ? String(n).padStart(2, '0') : '');

/**
 * Adding a flight on the map.
 *
 * The sentence in the field is the one source of truth: typing changes it,
 * and tapping the map or a chip rewrites it, so what is written always says
 * what will be saved.
 */
export function useTripEntry(input: {
  flights: FlightJourney[];
  visits: Visit[];
  countries: Country[];
}) {
  const { flights, visits, countries } = input;
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  /** Airports settled by a tap or a choice, by the words that name them. */
  const [picked, setPicked] = useState<ReadonlyMap<string, Airport>>(new Map());
  /** Alpha-3 of the country lighting up after a flight was added. */
  const [celebratedIso, setCelebratedIso] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [addFlight, { isLoading: isSaving }] = useAddFlightMutation();
  const [removeFlight] = useRemoveFlightMutation();
  const [removeVisit] = useRemoveVisitMutation();
  const [fetchFlights] = useLazyGetFlightsQuery();
  const [fetchVisits] = useLazyGetVisitsQuery();
  const { focusJourney } = useMapFocus();
  const { showToast } = useToast();

  const flownCounts = useMemo(() => countAirportVisits(flights), [flights]);
  const home = useMemo(() => homeAirport(flights), [flights]);
  const repeats = useMemo(
    () => (isOpen ? repeatTrips(flights) : []),
    [isOpen, flights],
  );
  const countryIsoByName = useMemo(
    () =>
      new Map(countries.map((c) => [fold(c.name), c.isoCode2 as string])),
    [countries],
  );

  const parsed = useMemo(
    () => parseTrip(text, { countryIsoByName }),
    [text, countryIsoByName],
  );
  const { answers, byCode } = usePlaces(parsed.places, flownCounts);

  const read = parsed.places.map((place) => {
    const key = phraseKey(place);
    const answer = answers.get(key);
    return {
      place,
      key,
      answer,
      airport:
        picked.get(key) ??
        (answer && !answer.mustChoose ? (answer.options[0] ?? null) : null),
    };
  });

  const only = read.length === 1 ? read[0].airport : null;
  const startsAtHome = Boolean(only && home && home.id !== only.id);
  const named = read.flatMap((r) => (r.airport ? [r.airport] : []));
  const stops = (startsAtHome ? [home!, ...named] : named).filter(
    (stop, i, all) => i === 0 || stop.id !== all[i - 1].id,
  );
  const isSettled = read.every((r) => r.airport);
  const isBackAtStart =
    stops.length > 2 && stops[0].id === stops[stops.length - 1].id;
  const isReturn = parsed.isReturn && !isBackAtStart;
  const isReady = isSettled && stops.length >= 2;

  const legStops = isReturn && stops.length >= 2 ? [...stops, stops[0]] : stops;
  const km = legStops
    .slice(1)
    .reduce((sum, stop, i) => sum + kmBetween(lonLat(legStops[i]), lonLat(stop)), 0);

  /** The first place still worth asking about. */
  const question =
    read.find(
      (r) => r.answer && r.answer.options.length > 1 && !picked.has(r.key),
    ) ?? null;
  const unknown = read.find((r) => r.answer && r.answer.options.length === 0);

  /* The preview is drawn by the same component as any other journey, so it
     flies the way every flight on the map does. */
  const draftKey = legStops.map((s) => s.id).join('-');
  const draft = useMemo<FlightJourney | null>(() => {
    if (!isOpen || legStops.length < 2) return null;
    let hash = 0;
    for (const char of draftKey) hash = (hash * 31 + char.charCodeAt(0)) % 900_000;
    return {
      id: DRAFT_ID - hash,
      journeyDate: null,
      datePrecision: 'day',
      isRoundTrip: false,
      notes: null,
      sortIndex: 0,
      createdAt: '',
      updatedAt: '',
      legs: legStops.slice(1).map((arrival, i) => ({
        id: DRAFT_ID - i,
        legOrder: i + 1,
        travelMode: 'flight' as const,
        departureAirport: legStops[i],
        arrivalAirport: arrival,
        distanceKm: kmBetween(lonLat(legStops[i]), lonLat(arrival)),
      })),
    };
    // draftKey stands for the stops, which are a new array every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, draftKey]);

  /** Rewrite the sentence, remembering which airport each name stands for. */
  const write = useCallback(
    (next: { stops: Airport[]; date: TripDate | null; isReturn: boolean }) => {
      const names = new Map<string, Airport>();
      const places = next.stops.map((stop) => {
        const name = placeName(stop);
        const parts = parseTrip(name).places;
        // A name the parser would split, or one already meaning a different
        // airport of the same city, is written as its code.
        const clash = names.get(phraseKey({ text: name }));
        const isClear =
          parts.length === 1 && parts[0].text === name && (!clash || clash.id === stop.id);
        const spoken = isClear ? name : stop.iataCode;
        names.set(phraseKey({ text: spoken }), stop);
        return spoken;
      });
      setPicked((current) => new Map([...current, ...names]));
      setText(composeTrip({ places, date: next.date, isReturn: next.isReturn }));
      setNotice(null);
    },
    [],
  );

  const { date } = parsed;
  const addStop = (airport: Airport) => {
    if (isSaving) return;
    const start = stops.length > 0 ? stops : home ? [home] : [];
    if (start[start.length - 1]?.id === airport.id) {
      setNotice(`You are already in ${placeName(airport)}. Tap where you went next`);
      return;
    }
    write({ stops: [...start, airport], date, isReturn: parsed.isReturn });
  };

  const close = useCallback(() => {
    setIsOpen(false);
    setText('');
    setNotice(null);
  }, []);

  const open = useCallback(() => {
    track('map_interact', { kind: 'add-flight' });
    setPicked(new Map());
    setText('');
    setNotice(null);
    setIsOpen(true);
  }, []);

  const undoSaved = async (knownFlights: Set<number>, knownVisits: Set<number>) => {
    try {
      /*
        One entry can save as several journeys (a ground transfer splits it)
        and marks countries of its own accord, so the way back is to remove
        what was not there before.
      */
      const [nowFlights, nowVisits] = await Promise.all([
        fetchFlights().unwrap(),
        fetchVisits().unwrap(),
      ]);
      const added = nowFlights.filter((f) => !knownFlights.has(f.id));
      const addedIds = new Set(added.map((f) => f.id));
      for (const visit of nowVisits) {
        if (
          !knownVisits.has(visit.id) &&
          visit.source === 'flight' &&
          visit.flightJourneyId !== null &&
          addedIds.has(visit.flightJourneyId)
        ) {
          await removeVisit(visit.id).unwrap();
        }
      }
      for (const id of addedIds) await removeFlight(id).unwrap();
      showToast('Flight removed', { key: 'trip-entry' });
    } catch {
      showToast('Could not undo that flight', { tone: 'error', key: 'trip-entry' });
    }
  };

  const save = async () => {
    if (!isReady || isSaving) return;
    const isSimpleReturn = isReturn && stops.length === 2;
    const chain = isSimpleReturn ? stops : legStops;
    const when = buildDateDto(
      date ? String(date.year) : '',
      pad(date?.month),
      pad(date?.day),
    );
    const markedBefore = new Set(visits.map((v) => v.country?.isoCode2));
    const knownVisits = new Set(visits.map((v) => v.id));
    const knownFlights = new Set(flights.map((f) => f.id));
    try {
      const journey = await addFlight({
        airportIds: chain.map((stop) => stop.id),
        isRoundTrip: isSimpleReturn,
        journeyDate: when.journeyDate || undefined,
        datePrecision: when.datePrecision,
      }).unwrap();
      close();
      focusJourney(journey.id);

      const newCountries = countries.filter(
        (country) =>
          !markedBefore.has(country.isoCode2) &&
          stops.some((stop) => stop.countryIso === country.isoCode2),
      );
      newCountries.forEach((country, i) => {
        window.setTimeout(() => setCelebratedIso(country.isoCode), 700 + i * 1400);
      });
      if (newCountries.length > 0) {
        window.setTimeout(
          () => setCelebratedIso(null),
          700 + newCountries.length * 1400,
        );
      }
      showToast(
        journey.splitInto && journey.splitInto > 1
          ? `Added as ${journey.splitInto} journeys - nearby airports mean a ground transfer`
          : newCountries.length > 0
            ? `Added. New: ${newCountries.map((c) => c.name).join(', ')}`
            : 'Flight added',
        {
          tone: 'success',
          key: 'trip-entry',
          action: {
            label: 'Undo',
            onAction: () => undoSaved(knownFlights, knownVisits),
          },
        },
      );
    } catch {
      showToast('Could not add that flight', { tone: 'error', key: 'trip-entry' });
    }
  };

  const start = stops[0] ?? home;
  const hint =
    notice ??
    (unknown
      ? unknown.answer?.failed
        ? 'Could not look that up. Check your connection'
        : `No airport found for "${unknown.place.text}"`
      : stops.length === 0 && read.length === 0
        ? home
          ? `Where to from ${placeName(home)}?`
          : 'Tap where you took off, or type it'
        : stops.length === 1 && isSettled
          ? `From ${placeName(start!)}. Where to?`
          : isReady
            ? `${Math.round(km).toLocaleString()} km. Add it, or tap another stop`
            : question?.answer?.mustChoose
              ? 'Which airport?'
              : 'Looking it up');

  return {
    isOpen,
    open,
    close,
    text,
    setText: (next: string) => {
      setText(next);
      setNotice(null);
    },
    hint,
    isProblem: Boolean(unknown) && !notice,
    setNotice,
    stops,
    draft,
    km,
    date,
    isReturn: parsed.isReturn,
    canReturn: stops.length >= 2 && !isBackAtStart,
    isReady,
    isSaving,
    question,
    choose: (key: string, airport: Airport) =>
      setPicked((current) => new Map(current).set(key, airport)),
    addStop,
    addByCode: async (code: string) => {
      const airport = await byCode(code);
      if (airport) addStop(airport);
      else setNotice('Could not load that airport. Try typing it');
    },
    undoStop: () => {
      const left = stops.slice(0, -1);
      const isEmpty = left.length === 0 || (left.length === 1 && left[0].id === home?.id);
      write({
        stops: isEmpty ? [] : left,
        date: isEmpty ? null : date,
        isReturn: !isEmpty && parsed.isReturn,
      });
    },
    setDate: (next: TripDate | null) =>
      write({ stops, date: next, isReturn: parsed.isReturn }),
    toggleReturn: () => write({ stops, date, isReturn: !parsed.isReturn }),
    repeats,
    repeat: (trip: RepeatTrip) =>
      write({ stops: trip.stops, date: null, isReturn: trip.isReturn }),
    save,
    home,
    celebratedIso,
  };
}

export type TripEntry = ReturnType<typeof useTripEntry>;
