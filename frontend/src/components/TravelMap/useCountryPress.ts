import { useCallback, useEffect, useMemo, useRef } from 'react';

/** Long enough not to fire on a slow tap, short enough not to feel hung. */
const HOLD_MS = 500;
/** Same slop as the tap guard: a hold that drifts is a pan. */
const HOLD_SLOP_PX = 14;

interface CountryPressOptions {
  onCountryClick?: (isoCode: string) => void;
  onCountryLongPress?: (isoCode: string) => void;
}

/**
 * Tap, hold and right-click on a country, shared by the SVG countries and the
 * WebGL globe. A hold cancels if the finger moves, and once it has fired it
 * swallows the click that follows it.
 */
export function useCountryPress({
  onCountryClick,
  onCountryLongPress,
}: CountryPressOptions) {
  const timerRef = useRef<number | null>(null);
  const firedRef = useRef(false);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const actionsRef = useRef({ onCountryClick, onCountryLongPress });
  actionsRef.current = { onCountryClick, onCountryLongPress };

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);
  useEffect(() => cancel, [cancel]);

  return useMemo(
    () => ({
      cancel,
      click(isoCode: string | null | undefined, clickable: boolean) {
        // The hold already acted; do not also treat it as a tap.
        if (firedRef.current) {
          firedRef.current = false;
          return;
        }
        if (clickable && isoCode) actionsRef.current.onCountryClick?.(isoCode);
      },
      down(event: React.PointerEvent, isoCode: string | null | undefined) {
        if (!actionsRef.current.onCountryLongPress || !isoCode) return;
        firedRef.current = false;
        originRef.current = { x: event.clientX, y: event.clientY };
        cancel();
        timerRef.current = window.setTimeout(() => {
          firedRef.current = true;
          actionsRef.current.onCountryLongPress?.(isoCode);
        }, HOLD_MS);
      },
      move(event: React.PointerEvent) {
        const origin = originRef.current;
        if (!origin) return;
        const moved = Math.hypot(
          event.clientX - origin.x,
          event.clientY - origin.y,
        );
        if (moved > HOLD_SLOP_PX) cancel();
      },
      /** Right-click opens the card too; some browsers click after it. */
      contextMenu(
        event: React.MouseEvent,
        isoCode: string | null | undefined,
        clickable: boolean,
      ) {
        if (!actionsRef.current.onCountryLongPress || !isoCode || !clickable)
          return;
        event.preventDefault();
        cancel();
        firedRef.current = true;
        actionsRef.current.onCountryLongPress(isoCode);
      },
    }),
    [cancel],
  );
}
