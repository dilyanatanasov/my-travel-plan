/**
 * Reads "Sofia to Rome, Aug 2025, return" the way a person would.
 *
 * Pure text work: which places were named, when, and whether it was there and
 * back. Turning a name into an airport is usePlaces' job, because that needs
 * the server.
 */

export interface TripDate {
  year: number;
  /** 1-12 */
  month?: number;
  day?: number;
}

export interface PlacePhrase {
  text: string;
  /** Alpha-2 of a country typed after the place: "Paris, France". */
  countryIso?: string;
}

export interface ParsedTrip {
  places: PlacePhrase[];
  date: TripDate | null;
  isReturn: boolean;
}

/** Lower case, no accents, single spaces: how two spellings are compared. */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ø/g, 'o')
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/** Whole words only, or Marrakesh is a trip in March. */
const word = (body: string) =>
  new RegExp(`(?<![\\p{L}\\d])${body}(?![\\p{L}\\d])`, 'iu');

const M =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const Y = '((?:19|20)\\d{2})';
const D = '(\\d{1,2})(?:st|nd|rd|th)?';

const monthOf = (name: string) =>
  MONTHS.findIndex((m) => name.toLowerCase().startsWith(m.toLowerCase())) + 1;

function realDate(year: number, month?: number, day?: number): TripDate | null {
  if (month === undefined) return { year };
  if (month < 1 || month > 12) return null;
  if (day === undefined) return { year, month };
  if (day < 1 || day > new Date(year, month, 0).getDate()) return null;
  return { year, month, day };
}

/** No year given: the last time that date came round. */
function lastTime(now: Date, month: number, day?: number): TripDate | null {
  const thisYear = now.getFullYear();
  const isAhead =
    month > now.getMonth() + 1 ||
    (month === now.getMonth() + 1 && day !== undefined && day > now.getDate());
  return realDate(isAhead ? thisYear - 1 : thisYear, month, day);
}

const dayOf = (date: Date): TripDate => ({
  year: date.getFullYear(),
  month: date.getMonth() + 1,
  day: date.getDate(),
});

type DateRule = [RegExp, (m: RegExpMatchArray, now: Date) => TripDate | null];

/** Most specific first; the first that yields a real date wins. */
const DATE_RULES: DateRule[] = [
  [word(`${Y}-(\\d{1,2})-(\\d{1,2})`), (m) => realDate(+m[1], +m[2], +m[3])],
  [
    word(`(\\d{1,2})[/.-](\\d{1,2})[/.-]${Y}`),
    // Day first; month first only when that is the one way it can be read.
    (m) => realDate(+m[3], +m[2], +m[1]) ?? realDate(+m[3], +m[1], +m[2]),
  ],
  [word(`(\\d{1,2})[/.-]${Y}`), (m) => realDate(+m[2], +m[1])],
  [word(`${Y}[/-](\\d{1,2})`), (m) => realDate(+m[1], +m[2])],
  [
    word(`${D}(?:\\s+of)?\\s+${M}\\.?,?\\s+${Y}`),
    (m) => realDate(+m[3], monthOf(m[2]), +m[1]),
  ],
  [
    word(`${M}\\.?\\s+${D},?\\s+${Y}`),
    (m) => realDate(+m[3], monthOf(m[1]), +m[2]),
  ],
  [word(`${M}\\.?,?\\s+${Y}`), (m) => realDate(+m[2], monthOf(m[1]))],
  [
    word(`${D}(?:\\s+of)?\\s+${M}`),
    (m, now) => lastTime(now, monthOf(m[2]), +m[1]),
  ],
  [word(`${M}\\s+${D}`), (m, now) => lastTime(now, monthOf(m[1]), +m[2])],
  [word(Y), (m) => realDate(+m[1])],
  [word('today'), (_, now) => dayOf(now)],
  [
    word('yesterday'),
    (_, now) =>
      dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)),
  ],
  [word('last year'), (_, now) => ({ year: now.getFullYear() - 1 })],
  [word('this year'), (_, now) => ({ year: now.getFullYear() })],
  // A bare month only at the very end: "Mar del Plata" is a place.
  [
    new RegExp(`(?<=[\\s,])${M}[\\s,]*$`, 'iu'),
    // "SOF MAR" is Maracaibo, not March.
    (m, now) =>
      /^[A-Z]{3}$/.test(m[1]) ? null : lastTime(now, monthOf(m[1])),
  ],
];

const RETURN =
  /(?<![\p{L}\d])(?:and\s+)?(?:round[\s-]*trip|return(?:\s+trip)?|returning|both ways|and back|there and back)(?![\p{L}\d])/iu;

/** Countries that are also the city you land in, so never just a qualifier. */
const CITY_COUNTRIES = new Set([
  'singapore', 'luxembourg', 'monaco', 'djibouti', 'san marino', 'malta',
  'maldives', 'mauritius', 'seychelles',
]);

export function parseTrip(
  input: string,
  options: { now?: Date; countryIsoByName?: ReadonlyMap<string, string> } = {},
): ParsedTrip {
  const { now = new Date(), countryIsoByName } = options;
  let text = ` ${input} `;

  const isReturn = RETURN.test(text);
  if (isReturn) text = text.replace(RETURN, ' , ');

  let date: TripDate | null = null;
  for (const [pattern, read] of DATE_RULES) {
    const match = text.match(pattern);
    date = match && read(match, now);
    if (match && date) {
      text = text.replace(pattern, ' , ');
      break;
    }
  }

  text = text
    .replace(/→|➔|=>|->|>|\s[-–—]+\s/g, ' to ')
    .replace(/\s(?:in|on|at|during|around)\s*(?=,|$)/gi, ' ')
    .replace(
      /^[\s,]*(?:(?:i|we)\s+)?(?:flew|fly|flying|flights?|went|travell?ed|trip)(?![\p{L}])/iu,
      ' ',
    )
    .replace(/^[\s,]*(?:from|to)\s/i, ' ');

  // "Tokyo via Istanbul" passes Istanbul first.
  const via = text.match(/^(?:(.*)\sto\s)?([^,]*?)\svia\s+([^,]+)(.*)$/i);
  if (via) text = `${via[1] ?? ''} to ${via[3]} to ${via[2]}${via[4]}`;
  // "Rome from Sofia" starts in Sofia.
  const from = text.match(/^\s*([^,]+?)\s+from\s+([^,]+?)\s*(,.*)?$/i);
  if (from && !/\sto\s/i.test(` ${from[1]} ${from[2]} `)) {
    text = `${from[2]} to ${from[1]}${from[3] ?? ''}`;
  }

  const places: PlacePhrase[] = [];
  const pieces = text.split(/(,|;|\n|\s(?:to|then|and|via|from|&)(?=\s))/i);
  let isAfterComma = false;
  for (const piece of pieces) {
    const name = piece.trim();
    if (!name) continue;
    if (/^(?:,|;|to|then|and|via|from|&)$/i.test(name)) {
      isAfterComma = name === ',';
      continue;
    }
    const folded = fold(name);
    if (!folded) continue;
    const countryIso = countryIsoByName?.get(folded);
    const previous = places[places.length - 1];
    if (
      countryIso &&
      isAfterComma &&
      previous &&
      !previous.countryIso &&
      !CITY_COUNTRIES.has(folded) &&
      !countryIsoByName?.has(fold(previous.text))
    ) {
      previous.countryIso = countryIso;
      continue;
    }
    // "VAR VIE" and "sof-fco": codes with nothing between them but a gap.
    const isCodes =
      /^[A-Z]{3}(?:[\s/-]+[A-Z]{3})+$/.test(name) ||
      /^[a-z]{3}(?:[/-][a-z]{3})+$/i.test(name);
    const names = isCodes ? name.split(/[\s/-]+/) : [name];
    places.push(...names.map((one) => ({ text: one })));
  }

  return {
    places: places.filter(
      (place, i) => i === 0 || fold(place.text) !== fold(places[i - 1].text),
    ),
    date,
    isReturn,
  };
}

export function formatTripDate(date: TripDate): string {
  return [date.day, date.month && MONTHS[date.month - 1], date.year]
    .filter(Boolean)
    .join(' ');
}

/** The sentence for a trip built by tapping: what parseTrip would read back. */
export function composeTrip(trip: {
  places: string[];
  date: TripDate | null;
  isReturn: boolean;
}): string {
  if (trip.places.length === 0) return '';
  return [
    trip.places.join(' to '),
    trip.date && formatTripDate(trip.date),
    trip.isReturn && 'return',
  ]
    .filter(Boolean)
    .join(', ');
}
