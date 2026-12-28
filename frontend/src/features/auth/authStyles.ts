/**
 * Shared form classes for the auth screens.
 *
 * Inputs are min-h-11 (44px) so they meet the touch-target guidance the rest
 * of the app currently fails — see the mobile pass (roadmap item 2).
 */
export const inputClass =
  'w-full min-h-11 px-3 py-2 border border-line rounded-lg bg-surface-sunken text-ink text-base ' +
  'focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent ' +
  'disabled:bg-surface-sunken disabled:cursor-not-allowed';

export const inputErrorClass =
  'border-danger focus:ring-danger';

export const labelClass = 'block text-sm font-medium text-ink mb-1';

export const submitClass =
  'w-full min-h-11 py-2.5 px-4 rounded-lg text-white font-medium bg-brand-600 ' +
  'hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-brand-500 ' +
  'focus:ring-offset-2 transition-colors disabled:opacity-50 ' +
  'disabled:cursor-not-allowed';

export const fieldErrorClass = 'mt-1 text-sm text-danger';

/** Pull a usable message out of an RTK Query error shape. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  const data = (error as { data?: { message?: string | string[] } })?.data;
  const message = data?.message;
  if (Array.isArray(message)) return message[0] ?? fallback;
  if (typeof message === 'string') return message;
  if ((error as { status?: unknown })?.status === 'FETCH_ERROR') {
    return 'Could not reach the server. Is the backend running?';
  }
  return fallback;
}
