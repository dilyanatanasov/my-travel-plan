import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

/** 'celebrate' is for the rare moments: first country, a finished continent. */
type ToastTone = 'neutral' | 'success' | 'error' | 'celebrate';

interface ToastAction {
  label: string;
  onAction: () => void | Promise<void>;
}

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
}

interface ShowToastOptions {
  tone?: ToastTone;
  action?: ToastAction;
  /** Milliseconds before auto-dismiss. Undo toasts get longer by default. */
  durationMs?: number;
  /**
   * Coalescing key: a new toast with the same key replaces the previous
   * one instead of stacking under it. Cycling a country's status fires a
   * toast per tap, and four of them queued up is clutter, not feedback
   * (friend feedback, 2026-08-17).
   */
  key?: string;
}

interface ToastContextValue {
  showToast: (message: string, options?: ShowToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_DURATION = 4000;
const ACTION_DURATION = 8000;

/** A shape as well as a colour, so the tone survives without either alone. */
function ToneIcon({ tone }: { tone: 'success' | 'error' }) {
  return (
    <svg
      className={`w-5 h-5 flex-shrink-0 ${
        tone === 'error' ? 'text-danger' : 'text-map-transit'
      }`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d={tone === 'error' ? 'M12 7.5v5M12 16h.01' : 'm8 12.5 2.7 2.7L16 9.5'} />
    </svg>
  );
}

/**
 * Minimal toast system.
 *
 * Exists mainly so destructive actions can offer undo: removing a country used
 * to delete its date, notes and visit type with no confirmation and no way
 * back, which on a phone is one mis-tap away at all times.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const byKey = useRef(new Map<string, number>());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, options: ShowToastOptions = {}) => {
      // Same key = same conversation: the newer message replaces the older.
      if (options.key !== undefined) {
        const previous = byKey.current.get(options.key);
        if (previous !== undefined) dismiss(previous);
      }

      const id = nextId.current++;
      if (options.key !== undefined) byKey.current.set(options.key, id);
      const duration =
        options.durationMs ??
        (options.action ? ACTION_DURATION : DEFAULT_DURATION);

      setToasts((current) => [
        ...current,
        { id, message, tone: options.tone ?? 'neutral', action: options.action },
      ]);

      timers.current.set(
        id,
        setTimeout(() => dismiss(id), duration)
      );
    },
    [dismiss]
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        // aria-live so the message is announced; the region itself must exist
        // in the DOM before the toast appears for that to work reliably.
        aria-live="polite"
        aria-atomic="false"
        // Above the phone's tab bar, which publishes its height; elsewhere
        // just clear of the screen's own edge.
        style={{
          bottom: 'var(--tab-bar-height, env(safe-area-inset-bottom, 0px))',
        }}
        className="fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-3 pb-2 sm:pb-4 pointer-events-none sm:items-end sm:pr-6"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rise-in pointer-events-auto w-full sm:w-auto sm:min-w-[20rem] max-w-md min-h-14 flex items-center gap-2 rounded-xl pl-4 pr-1 shadow-lg text-sm ${
              toast.tone === 'celebrate'
                ? 'bg-[#f6a06b] text-[#2a1405] py-2'
                : 'border border-line-strong bg-surface text-ink'
            }`}
          >
            {(toast.tone === 'success' || toast.tone === 'error') && <ToneIcon tone={toast.tone} />}
            <span
              className={`flex-1 py-2 ${
                toast.tone === 'celebrate' ? 'font-display text-xl leading-tight' : ''
              }`}
            >{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={async () => {
                  dismiss(toast.id);
                  await toast.action?.onAction();
                }}
                className={`flex-shrink-0 min-h-11 px-3 rounded-lg font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  toast.tone === 'celebrate'
                    ? 'bg-[#2a1405] text-[#fdf3e3]'
                    : 'text-brand-text hover:bg-surface-sunken'
                }`}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss"
              className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-lg opacity-70 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return context;
}
