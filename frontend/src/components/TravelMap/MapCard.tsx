import { useEffect, useRef, type ReactNode } from 'react';
import { useSwipeDismiss } from './useSwipeDismiss';

interface MapCardProps {
  label: string;
  onClose: () => void;
  /** What the card is about; focus moves here when it changes. */
  subject: string | number;
  /** 'status' announces the card without taking the focus. */
  role?: 'dialog' | 'status';
  className?: string;
  children: ReactNode;
}

/**
 * The floating card over the map: country, stop and journey alike.
 *
 * One place for where it sits and how it goes away - swipe down, Escape, or
 * the close button inside. (A tap on the map and the Back gesture belong to
 * the map itself, which knows what else that tap might mean.)
 *
 * The outer box spans from below the map's top controls to the card's
 * anchor, so the card grows upwards inside it and can never leave the map.
 */
function MapCard({
  label,
  onClose,
  subject,
  role = 'dialog',
  className = '',
  children,
}: MapCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  useSwipeDismiss(cardRef, onClose);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (role === 'dialog') cardRef.current?.focus({ preventScroll: true });
  }, [role, subject]);

  return (
    <div className="absolute z-20 left-3 right-3 sm:right-auto sm:w-96 bottom-20 lg:bottom-4 lg:left-auto lg:right-20 top-16 md:top-3 flex flex-col justify-end pointer-events-none">
      <div
        ref={cardRef}
        tabIndex={-1}
        role={role}
        aria-label={label}
        className={`map-card-in map-glass rounded-2xl border shadow-xl w-full max-w-sm [max-height:min(100%,60dvh)] sm:[max-height:100%] overflow-y-auto overscroll-contain pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${className}`}
      >
        {/* The grip says "swipe me"; a mouse has the close button. */}
        <div
          aria-hidden="true"
          className="hidden [@media(pointer:coarse)]:block w-9 h-1 rounded-full mx-auto -mt-1.5 mb-2 bg-ink/25"
        />
        {children}
      </div>
    </div>
  );
}

export function MapCardClose({
  label,
  onClose,
}: {
  label: string;
  onClose: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      className="map-glass-hover flex-shrink-0 w-11 h-11 -mr-2 -mt-2 flex items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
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
  );
}

export default MapCard;
