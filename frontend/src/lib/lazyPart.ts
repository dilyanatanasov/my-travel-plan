import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

let prefetching = 0;

/** True while parts are being fetched before anyone has asked for them. */
export const isPrefetching = (): boolean => prefetching > 0;

type LazyPart<Props> = LazyExoticComponent<ComponentType<Props>> & {
  /** Fetch the code ahead of need. Never throws: a real use will retry. */
  preload: () => void;
};

/** React.lazy, plus a way to have the code ready before it is needed. */
export function lazyPart<Props>(
  load: () => Promise<{ default: ComponentType<Props> }>,
): LazyPart<Props> {
  return Object.assign(lazy(load), {
    preload: () => {
      prefetching += 1;
      load()
        .catch(() => undefined)
        .finally(() => {
          prefetching -= 1;
        });
    },
  });
}

/**
 * Fetch parts once the browser has nothing better to do, so opening one is as
 * quick as if it had shipped with the page. Skipped for people saving data.
 */
export function preloadWhenIdle(parts: { preload: () => void }[]): () => void {
  const { connection } = navigator as { connection?: { saveData?: boolean } };
  if (connection?.saveData || !navigator.onLine) return () => undefined;

  const run = () => parts.forEach((part) => part.preload());
  // Safari has no requestIdleCallback.
  if (!('requestIdleCallback' in window)) {
    const timer = globalThis.setTimeout(run, 1500);
    return () => globalThis.clearTimeout(timer);
  }
  const handle = window.requestIdleCallback(run, { timeout: 5000 });
  return () => window.cancelIdleCallback(handle);
}
