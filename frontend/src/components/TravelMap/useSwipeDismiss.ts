import { useEffect, useRef, type RefObject } from 'react';

/** How far down, or how fast, a swipe must go to put the card away. */
const DISMISS_DISTANCE = 72;
const FLICK_DISTANCE = 24;
const FLICK_SPEED = 0.5; // px per ms
const EXIT_MS = 180;

export function shouldDismiss(distance: number, elapsedMs: number): boolean {
  if (distance >= DISMISS_DISTANCE) return true;
  return (
    distance >= FLICK_DISTANCE &&
    distance / Math.max(elapsedMs, 1) >= FLICK_SPEED
  );
}

/** Whether anything under the finger still has content above to scroll to. */
function canScrollUp(from: EventTarget | null, card: HTMLElement): boolean {
  let node = from instanceof Element ? from : null;
  while (node) {
    if (node.scrollTop > 0) return true;
    if (node === card) return false;
    node = node.parentElement;
  }
  return false;
}

/**
 * Swipe a card down to put it away.
 *
 * Native touch listeners because the decision has to be made on the first
 * move, by cancelling it: React's are passive, and once the browser starts
 * scrolling there is no taking the gesture back. The card is moved directly
 * rather than through state, so following the finger re-renders nothing.
 */
export function useSwipeDismiss(
  cardRef: RefObject<HTMLElement>,
  onDismiss: () => void,
): void {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    let start: { x: number; y: number; at: number } | null = null;
    let swiping = false;
    let exitTimer = 0;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const move = (offset: string, animate: boolean) => {
      card.style.transition =
        animate && !still ? `transform ${EXIT_MS}ms ease-out` : 'none';
      card.style.transform = offset;
    };

    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      swiping = false;
      start =
        event.touches.length === 1 && !exitTimer
          ? { x: touch.clientX, y: touch.clientY, at: event.timeStamp }
          : null;
    };

    const onMove = (event: TouchEvent) => {
      if (!start) return;
      const dx = event.touches[0].clientX - start.x;
      const dy = event.touches[0].clientY - start.y;
      if (!swiping) {
        if (dx === 0 && dy === 0) return;
        if (dy <= Math.abs(dx) || canScrollUp(event.target, card)) {
          start = null; // a scroll or a sideways move, not ours
          return;
        }
        swiping = true;
      }
      event.preventDefault();
      move(`translateY(${Math.max(dy, 0)}px)`, false);
    };

    const onEnd = (event: TouchEvent) => {
      if (!start || !swiping) return;
      const distance = event.changedTouches[0].clientY - start.y;
      const dismissed =
        event.type === 'touchend' &&
        shouldDismiss(distance, event.timeStamp - start.at);
      start = null;
      swiping = false;
      if (!dismissed) {
        move('', true);
        return;
      }
      // The finger may have started on a button; it did not mean to press it.
      event.preventDefault();
      move('translateY(110%)', true);
      exitTimer = window.setTimeout(
        () => dismissRef.current(),
        still ? 0 : EXIT_MS,
      );
    };

    card.addEventListener('touchstart', onStart, { passive: true });
    card.addEventListener('touchmove', onMove, { passive: false });
    card.addEventListener('touchend', onEnd);
    card.addEventListener('touchcancel', onEnd);
    return () => {
      window.clearTimeout(exitTimer);
      card.removeEventListener('touchstart', onStart);
      card.removeEventListener('touchmove', onMove);
      card.removeEventListener('touchend', onEnd);
      card.removeEventListener('touchcancel', onEnd);
    };
  }, [cardRef]);
}
