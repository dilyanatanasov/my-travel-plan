import { Link } from 'react-router-dom';
import TripSearchPanel from '../features/search/tripSearch/TripSearchPanel';

/**
 * The v2 funnel at /search/trips: you know WHERE, this finds WHEN - the
 * discovery page next door answers the opposite question. Same secondary
 * chrome as WhereNextPage.
 */
function TripSearchPage() {
  return (
    <div className="scroll-page bg-canvas">
      <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10">
        <div className="flex items-center justify-between gap-3 mb-1">
          <h1 className="font-display font-normal text-3xl leading-tight text-ink">
            Find the right dates
          </h1>
          <div className="flex items-center gap-1">
            <Link
              to="/"
              className="flex-shrink-0 inline-flex items-center min-h-11 px-4 rounded-full border border-line-strong text-sm font-semibold text-ink whitespace-nowrap hover:bg-surface-sunken focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              Back to map
            </Link>
          </div>
        </div>
        <div className="flex items-center gap-2 mb-4 text-sm">
          <span className="px-2 py-0.5 rounded-full bg-secondary-soft text-secondary-text text-xs font-semibold">
            Beta
          </span>
          <Link
            to="/search"
            className="inline-flex items-center min-h-11 font-semibold text-brand-text underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            Not sure where? See ideas
          </Link>
        </div>
        <TripSearchPanel />
      </div>
    </div>
  );
}

export default TripSearchPage;
