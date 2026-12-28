import { describe, expect, it } from 'vitest';
import { composeTrip, fold, parseTrip } from './parseTrip';

const now = new Date(2026, 11, 28);
const countryIsoByName = new Map([
  ['france', 'FR'],
  ['singapore', 'SG'],
  ['italy', 'IT'],
]);
const read = (text: string) => {
  const trip = parseTrip(text, { now, countryIsoByName });
  return {
    places: trip.places.map((p) => p.text),
    date: trip.date,
    isReturn: trip.isReturn,
  };
};

describe('parseTrip', () => {
  it('reads the whole sentence', () => {
    expect(read('Sofia to Rome, Aug 2025, return')).toEqual({
      places: ['Sofia', 'Rome'],
      date: { year: 2025, month: 8 },
      isReturn: true,
    });
  });

  it('does not find months inside place names', () => {
    expect(read('Sofia to Marrakesh, 2025')).toMatchObject({
      places: ['Sofia', 'Marrakesh'],
      date: { year: 2025 },
    });
    expect(read('Mar del Plata')).toMatchObject({
      places: ['Mar del Plata'],
      date: null,
    });
    expect(read('Málaga to Decatur')).toMatchObject({ date: null });
  });

  it.each([
    ['14 Aug 2025', { year: 2025, month: 8, day: 14 }],
    ['14th of August 2025', { year: 2025, month: 8, day: 14 }],
    ['August 14, 2025', { year: 2025, month: 8, day: 14 }],
    ['2025-08-14', { year: 2025, month: 8, day: 14 }],
    ['14/08/2025', { year: 2025, month: 8, day: 14 }],
    ['08/14/2025', { year: 2025, month: 8, day: 14 }],
    ['14.8.2025', { year: 2025, month: 8, day: 14 }],
    ['03/2024', { year: 2024, month: 3 }],
    ['2024-03', { year: 2024, month: 3 }],
    ['Sept 2019', { year: 2019, month: 9 }],
    ['2016', { year: 2016 }],
    ['yesterday', { year: 2026, month: 12, day: 27 }],
    ['last year', { year: 2025 }],
    ['March', { year: 2026, month: 3 }],
    ['31 Dec', { year: 2025, month: 12, day: 31 }],
  ])('dates: %s', (text, date) => {
    expect(read(`Sofia to Rome ${text}`)).toMatchObject({
      places: ['Sofia', 'Rome'],
      date,
    });
    expect(read(`Sofia to Rome, ${text}, return`)).toMatchObject({
      places: ['Sofia', 'Rome'],
      date,
      isReturn: true,
    });
  });

  it('drops an impossible day instead of moving it', () => {
    expect(read('Rome 31 Feb 2025').date).toEqual({ year: 2025, month: 2 });
  });

  it('knows every way to say there and back', () => {
    for (const way of ['return', 'round trip', 'round-trip', 'and back', 'Return trip']) {
      expect(read(`NYC ${way}`)).toMatchObject({ places: ['NYC'], isReturn: true });
    }
    expect(read('NYC').isReturn).toBe(false);
  });

  it('separates stops however they are written', () => {
    const three = ['Sofia', 'Lisbon', 'Marrakesh'];
    expect(read('Sofia, Lisbon, Marrakesh').places).toEqual(three);
    expect(read('Sofia → Lisbon → Marrakesh').places).toEqual(three);
    expect(read('Sofia - Lisbon - Marrakesh').places).toEqual(three);
    expect(read('Sofia to Lisbon then Marrakesh').places).toEqual(three);
    expect(read('Sofia to Marrakesh via Lisbon').places).toEqual(three);
    expect(read('Sofia to Lisbon and Marrakesh').places).toEqual(three);
    expect(read('SOF-FCO').places).toEqual(['SOF', 'FCO']);
    expect(read('VAR VIE GVA').places).toEqual(['VAR', 'VIE', 'GVA']);
    expect(read('Baden-Baden').places).toEqual(['Baden-Baden']);
  });

  it('gets the direction right', () => {
    expect(read('Rome from Sofia').places).toEqual(['Sofia', 'Rome']);
    expect(read('flew from Sofia to Rome').places).toEqual(['Sofia', 'Rome']);
    expect(read('to Rome').places).toEqual(['Rome']);
  });

  it('keeps an unfinished sentence readable', () => {
    expect(read('Sofia to ').places).toEqual(['Sofia']);
    expect(read('Sofia to Rome in Aug 2025').places).toEqual(['Sofia', 'Rome']);
    expect(read('   ').places).toEqual([]);
  });

  it('reads a country after a comma as where the city is', () => {
    expect(parseTrip('Paris, France', { now, countryIsoByName }).places).toEqual([
      { text: 'Paris', countryIso: 'FR' },
    ]);
    expect(read('Rome, Singapore').places).toEqual(['Rome', 'Singapore']);
    expect(read('Sofia to Italy').places).toEqual(['Sofia', 'Italy']);
  });

  it('reads back what composeTrip writes', () => {
    const trip = {
      places: ['Sofia', 'São Paulo', "Xi'an"],
      date: { year: 2025, month: 5, day: 3 },
      isReturn: true,
    };
    expect(read(composeTrip(trip))).toEqual(trip);
  });

  it('folds spelling differences away', () => {
    expect(fold('São Paulo')).toBe(fold('sao paulo'));
    expect(fold('Kraków')).toBe('krakow');
  });
});
