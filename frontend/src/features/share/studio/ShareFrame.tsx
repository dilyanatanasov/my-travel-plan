import type { ReactNode } from 'react';
import Button from '../../../components/ui/Button';

interface ShareFrameProps {
  tall: boolean;
  children?: ReactNode;
  /** Shown over the frame while there is nothing in it yet. */
  waiting?: string | null;
  error?: string | null;
  onRetry?: () => void;
}

/**
 * Holds the export's own shape before it is drawn, so buttons never jump.
 * No taller than the screen leaves room for: whoever places it says how much
 * the rest of their screen takes in `--share-chrome`.
 */
function ShareFrame({ tall, children, waiting, error, onRetry }: ShareFrameProps) {
  const message = error ?? waiting;
  return (
    <div
      className={`relative w-full mx-auto rounded-2xl overflow-hidden bg-surface-sunken shadow-lg ${
        tall ? 'aspect-[9/16]' : 'aspect-[4/5]'
      }`}
      style={{
        maxWidth: `clamp(${tall ? '9rem' : '13rem'}, calc((100dvh - var(--share-chrome, 0px)) * ${
          tall ? 0.5625 : 0.8
        }), ${tall ? '19rem' : '100%'})`,
      }}
    >
      {children}
      {message && (
        <div
          role={error ? 'alert' : 'status'}
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-sunken px-6 text-center text-sm text-ink-muted"
        >
          <span>{message}</span>
          {error && onRetry && (
            <Button size="sm" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export default ShareFrame;
