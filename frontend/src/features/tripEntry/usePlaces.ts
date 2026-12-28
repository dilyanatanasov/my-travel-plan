import { useCallback, useEffect, useRef, useState } from 'react';
import type { Airport } from '../../types';
import {
  useLazyGetAirportByIataQuery,
  useLazySearchAirportsQuery,
} from '../flights/flightsApi';
import { useLazySearchCitiesQuery } from '../cities/citiesApi';
import { fold, type PlacePhrase } from './parseTrip';
import {
  familiarFirst,
  knownCodes,
  majorCodeNear,
  rankMatches,
} from './places';

export interface PlaceAnswer {
  /** Best guess first. Empty when no airport was found. */
  options: Airport[];
  /** A whole country was named: too vague to guess an airport from. */
  mustChoose: boolean;
  /** The lookup itself failed, which is not the same as finding nothing. */
  failed?: boolean;
}

/** Same words, same answer, whatever the capitals (codes excepted). */
export const phraseKey = (place: PlacePhrase) =>
  `${/^[A-Z]{3}$/.test(place.text) ? place.text : fold(place.text)}|${place.countryIso ?? ''}`;

const uniqueById = (airports: Airport[]) => [
  ...new Map(airports.map((airport) => [airport.id, airport])).values(),
];

/** Turns the places in a sentence into airports, a lookup per new phrase. */
export function usePlaces(
  places: PlacePhrase[],
  flownCounts: ReadonlyMap<string, number>,
) {
  const [answers, setAnswers] = useState<ReadonlyMap<string, PlaceAnswer>>(
    new Map(),
  );
  const askedRef = useRef(new Set<string>());
  const [searchAirports] = useLazySearchAirportsQuery();
  const [searchCities] = useLazySearchCitiesQuery();
  const [getByIata] = useLazyGetAirportByIataQuery();

  const byCode = useCallback(
    async (code: string): Promise<Airport | null> => {
      try {
        return await getByIata(code, true).unwrap();
      } catch {
        return null;
      }
    },
    [getByIata],
  );

  const lookUp = useCallback(
    async ({ text, countryIso }: PlacePhrase): Promise<PlaceAnswer> => {
      const codes = knownCodes(text);
      const [known, results] = await Promise.all([
        Promise.all(codes.map(byCode)),
        searchAirports(text, true).unwrap(),
      ]);
      const inCountry = known.filter(
        (a): a is Airport =>
          a !== null &&
          (!countryIso || Boolean(a.countryIso?.startsWith(countryIso))),
      );
      const match = rankMatches(text, results, countryIso);
      const isGood =
        match && match.kind !== 'name' && match.kind !== 'country';
      if (inCountry.length > 0) {
        const same = match?.kind === 'city' ? match.options : [];
        return { options: uniqueById([...inCountry, ...same]), mustChoose: false };
      }
      if (isGood) return { options: match.options, mustChoose: false };

      // The cities table knows spellings the airports table does not.
      if (match?.kind !== 'country') {
        const cities = await searchCities(text, true).unwrap();
        const city = cities.find(
          (c) => !countryIso || c.countryIso.startsWith(countryIso),
        );
        if (city) {
          const near = majorCodeNear(Number(city.longitude), Number(city.latitude));
          const airport = near && (await byCode(near));
          if (airport) return { options: [airport], mustChoose: false };
          const named = rankMatches(
            city.name,
            await searchAirports(city.name, true).unwrap(),
            city.countryIso,
          );
          if (named && named.kind !== 'country') {
            return { options: named.options, mustChoose: false };
          }
        }
      }
      return {
        options: match?.options ?? [],
        mustChoose: match?.kind === 'country',
      };
    },
    [byCode, searchAirports, searchCities],
  );

  const wanted = places.filter((place) => fold(place.text).length >= 2);
  const wantedKey = wanted.map(phraseKey).join(';');
  useEffect(() => {
    // Every keystroke makes a new phrase; only ask about the ones that stay.
    const timer = window.setTimeout(() => {
      for (const place of wanted) {
        const key = phraseKey(place);
        if (askedRef.current.has(key)) continue;
        askedRef.current.add(key);
        void lookUp(place)
          .catch(() => {
            askedRef.current.delete(key); // worth another go next time
            return { options: [], mustChoose: false, failed: true };
          })
          .then((answer: PlaceAnswer) =>
            setAnswers((current) =>
              new Map(current).set(key, {
                ...answer,
                options: familiarFirst(answer.options, flownCounts),
              }),
            ),
          );
      }
    }, 250);
    return () => window.clearTimeout(timer);
    // The joined key stands for the list, which is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedKey, lookUp]);

  return { answers, byCode };
}
