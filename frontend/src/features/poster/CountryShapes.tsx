import { useEffect, useMemo, useState } from 'react';
import { geoPath } from 'd3-geo';
import { fitCountry, loadStudioWorld, type StudioWorld } from '../share/studio/painter';

const INKS = ['#fff1dc', '#ffc857', '#1b2f4b'];
const FIRST = 9;

export interface ShapedCountry {
  name: string;
  /** Null when the name matches no country on the map; it gets a dot. */
  iso3: string | null;
}

/** Every country as its own outline, named. */
function CountryShapes({ countries }: { countries: ShapedCountry[] }) {
  const [world, setWorld] = useState<StudioWorld | null>(null);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    let active = true;
    loadStudioWorld()
      .then((loaded) => active && setWorld(loaded))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // One spare is not worth a button.
  const cut = countries.length > FIRST + 1 && !showAll;
  const shown = useMemo(() => (cut ? countries.slice(0, FIRST) : countries), [cut, countries]);
  const paths = useMemo(
    () =>
      shown.map(({ iso3 }) => {
        const found = iso3 && world?.fine.find((country) => country.iso3 === iso3);
        if (!found) return null;
        const { shape, projection } = fitCountry(found.feature, { x: 3, y: 3, w: 94, h: 74 });
        return geoPath(projection)(shape);
      }),
    [shown, world],
  );

  return (
    <>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-4 mt-5">
        {shown.map(({ name }, i) => (
          <li key={name} className="text-center">
            <svg viewBox="0 0 100 80" className="w-full max-h-28" aria-hidden="true">
              {paths[i] ? (
                <path d={paths[i]!} fill={INKS[(i + Math.floor(i / 3)) % 3]} />
              ) : (
                world && <circle cx="50" cy="40" r="7" fill={INKS[(i + Math.floor(i / 3)) % 3]} />
              )}
            </svg>
            <span className="block mt-1 text-sm font-semibold leading-tight">{name}</span>
          </li>
        ))}
      </ul>
      {cut && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-5 min-h-11 px-5 rounded-full bg-[#fff1dc] text-[#201e1d] text-[15px] font-bold hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1b2f4b]"
        >
          Show all {countries.length}
        </button>
      )}
    </>
  );
}

export default CountryShapes;
