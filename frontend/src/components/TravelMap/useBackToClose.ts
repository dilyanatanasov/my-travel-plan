import { useEffect, useRef } from 'react';

const MARKER = 'mapCard';

/**
 * Lets the phone's Back gesture close an open card instead of leaving.
 *
 * Opening adds a history entry for the same page; Back removes it and closes
 * the card. Closed any other way, the entry is taken out again so the next
 * Back does what it did before the card was opened.
 */
export function useBackToClose(isOpen: boolean, onClose: () => void): void {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    // The router's own fields are kept: to it this is the same page.
    window.history.pushState({ ...window.history.state, [MARKER]: true }, '');
    let closedByBack = false;
    const onPopState = () => {
      if (window.history.state?.[MARKER]) return;
      closedByBack = true;
      closeRef.current();
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      // Not when a link moved on: the current entry is then someone else's.
      if (!closedByBack && window.history.state?.[MARKER]) {
        window.history.back();
      }
    };
  }, [isOpen]);
}
