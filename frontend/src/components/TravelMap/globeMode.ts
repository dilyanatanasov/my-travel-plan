/**
 * Globe mode persists like a display preference, not a session whim: someone
 * who chose to look at their world as a globe gets it back next visit.
 */
const GLOBE_MODE_KEY = 'contrail:globe-mode';

export function readGlobeMode(): boolean {
  try {
    return localStorage.getItem(GLOBE_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveGlobeMode(on: boolean): void {
  try {
    localStorage.setItem(GLOBE_MODE_KEY, on ? '1' : '0');
  } catch {
    /* private browsing; the mode simply does not persist */
  }
}
