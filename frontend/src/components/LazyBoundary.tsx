import { Component, Suspense, type ReactNode } from 'react';
import ContrailLoader from './ContrailLoader';

interface LazyBoundaryProps {
  children: ReactNode;
  /** Shown while the code arrives. */
  fallback?: ReactNode;
  /**
   * Step back from a part that would not load. Without it, the part's place
   * is taken by a message and a way to try again.
   */
  onError?: () => void;
}

/**
 * Where a part that loads on demand goes. The wait and the failure stay
 * inside it: a panel that cannot be fetched must not take the map with it.
 */
class LazyBoundary extends Component<LazyBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (this.state.failed) {
      if (this.props.onError) return null;
      return (
        <div role="alert" className="py-10 text-center">
          <p className="text-sm text-ink-muted">This part did not load.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-2 min-h-11 px-3 rounded-lg text-sm font-medium text-brand-700 hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            Reload
          </button>
        </div>
      );
    }
    const { fallback, children } = this.props;
    return (
      <Suspense
        fallback={
          fallback ?? (
            <div className="flex justify-center py-10">
              <ContrailLoader />
            </div>
          )
        }
      >
        {children}
      </Suspense>
    );
  }
}

export default LazyBoundary;
