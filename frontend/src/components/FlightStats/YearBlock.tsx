import { useState } from 'react';
import type { YearStats } from '../../types';
import { formatKm } from '../../features/share/studio/painter';

interface YearBlockProps {
  byYear: YearStats[];
  strongestYear: YearStats | null;
}

/** Flights per year. Tapping a bar puts that year in the headline. */
function YearBlock({ byYear, strongestYear }: YearBlockProps) {
  const years = [...byYear].sort((a, b) => a.year - b.year);
  const [picked, setPicked] = useState<number | null>(null);
  if (years.length === 0) return null;

  const current =
    years.find((y) => y.year === (picked ?? strongestYear?.year)) ?? years[years.length - 1];
  const most = Math.max(...years.map((y) => y.flights));
  // Thinned rather than shrunk: a row of cut-off years says less than none.
  const isTight = years.length > 7;
  const step = years.length > 16 ? 3 : years.length > 10 ? 2 : 1;
  const flights = (n: number) => `${n} ${n === 1 ? 'flight' : 'flights'}`;

  return (
    <section className="bg-[#ffd23f] text-[#201e1d] p-5 py-7">
      <h3 className="font-display text-5xl leading-none" aria-live="polite">
        {current.year}
      </h3>
      <p className="mt-2 font-semibold">
        {flights(current.flights)}, {formatKm(current.distanceKm)} km
        {years.length > 1 && current.year === strongestYear?.year && '. Your biggest year'}
      </p>
      {years.length > 1 && (
        <div className={`flex items-end h-44 mt-5 ${isTight ? 'gap-1' : 'gap-2.5'}`}>
          {years.map((year, index) => {
            const isCurrent = year.year === current.year;
            const hasLabel = index % step === 0 || index === years.length - 1;
            return (
              <button
                key={year.year}
                type="button"
                aria-pressed={isCurrent}
                aria-label={`${year.year}: ${flights(year.flights)}, ${formatKm(year.distanceKm)} km`}
                onClick={() => setPicked(year.year)}
                className="group flex-1 min-w-0 h-full flex flex-col justify-end text-center text-sm font-bold rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#201e1d]"
              >
                {!isTight && <span className="mb-1">{year.flights}</span>}
                <span
                  className={`block rounded-t-lg rounded-b-sm transition-colors ${
                    isCurrent ? 'bg-[#201e1d]' : 'bg-[#c99a00] group-hover:bg-[#a87f00]'
                  }`}
                  // A one-flight year is still a bar, not a stray line.
                  style={{ height: `${Math.max(8, (year.flights / most) * 72)}%` }}
                />
                <span className="mt-1.5 h-5 whitespace-nowrap overflow-visible">
                  {hasLabel && (isTight ? `'${String(year.year).slice(2)}` : year.year)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default YearBlock;
