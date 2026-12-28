import { useMemo } from 'react';
import type { Country, Visit } from '../../types';
import { continentProgress } from '../../features/stats/continentProgress';

interface RegionProgressProps {
  countries: Country[];
  visits: Visit[];
}

/**
 * How much of each continent you have seen.
 *
 * A single global percentage is a number you read once; per-region progress
 * is a list of unfinished things, which is what actually pulls people back.
 * Untouched continents share one line: an empty bar looks like loading.
 *
 * The row computation (including the transit-doesn't-count rule) lives in
 * features/stats/continentProgress, shared with the milestone celebrations.
 */
function RegionProgress({ countries, visits }: RegionProgressProps) {
  const rows = useMemo(
    () => continentProgress(countries, visits),
    [countries, visits],
  );
  if (rows.length === 0) return null;

  const started = rows.filter((row) => row.visited > 0);
  const untouched = rows
    .filter((row) => row.visited === 0)
    .sort((a, b) => b.total - a.total)
    .map((row) => `${row.continent} (${row.total})`);

  return (
    <div>
      <h3 className="font-display text-2xl text-ink mb-4">
        {started.length > 0 ? "Where you've been" : 'The whole world to go'}
      </h3>
      {started.length === 0 && (
        <p className="text-[15px] text-ink-muted mb-3">
          Mark a country on the map and its continent starts to fill in here.
        </p>
      )}
      <ul className="space-y-3.5">
        {started.map((row) => {
          const percent = Math.round((row.visited / row.total) * 100);
          const remaining = row.total - row.visited;
          // "2 to go" only when the finish line is genuinely near: a short
          // count on a mostly-full bar is a plan, on an empty one it's noise.
          const nearlyDone =
            remaining > 0 && remaining <= 3 && row.visited / row.total >= 0.5;
          return (
            <li key={row.continent}>
              <div className="flex items-baseline justify-between gap-2 text-[15px]">
                <span className="text-ink font-semibold truncate">
                  {row.continent}
                </span>
                <span className="text-ink-muted tabular-nums flex-shrink-0">
                  {row.visited} of {row.total}
                  {nearlyDone && (
                    <span className="text-brand-text font-semibold">
                      , {remaining} to go
                    </span>
                  )}
                </span>
              </div>
              <div
                className="mt-1.5 h-4 rounded-full bg-surface-sunken overflow-hidden"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${row.continent}: ${row.visited} of ${row.total} countries`}
              >
                <div
                  className="h-full rounded-full bg-[#ee8048] transition-[width] duration-500"
                  /* Never so short that the round end vanishes. */
                  style={{ width: `${Math.max(percent, 4)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {untouched.length > 0 && (
        <p className="mt-5 text-[15px] text-ink-muted">
          <span className="font-semibold text-ink">Still to start:</span>{' '}
          {untouched.join(', ')}
        </p>
      )}
    </div>
  );
}

export default RegionProgress;
