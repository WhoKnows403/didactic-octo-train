export interface SwipeHandlers {
  onNext: () => void;
  onPrev: () => void;
}

export interface SwipeOptions {
  thresholdPx?: number;
}

/**
 * Attaches horizontal swipe navigation tailored for RTL flows.
 * Returns a cleanup callback to avoid listener accumulation across views.
 */
export function attachHorizontalSwipe(
  target: HTMLElement,
  handlers: SwipeHandlers,
  options: SwipeOptions = {},
): () => void {
  const threshold = options.thresholdPx ?? 52;
  let startX = 0;
  let startY = 0;
  let tracking = false;

  const onTouchStart = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (!touch || event.touches.length > 1) {
      tracking = false;
      return;
    }
    startX = touch.clientX;
    startY = touch.clientY;
    tracking = true;
  };

  const onTouchEnd = (event: TouchEvent): void => {
    if (!tracking) {
      return;
    }
    tracking = false;

    const touch = event.changedTouches[0];
    if (!touch) {
      return;
    }

    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    if (Math.abs(dx) < threshold || Math.abs(dy) >= Math.abs(dx)) {
      return;
    }

    // In RTL reading order, swiping right-to-left (negative dx) moves backward;
    // swiping left-to-right (positive dx) moves forward to the next item.
    if (dx > 0) {
      handlers.onNext();
    } else {
      handlers.onPrev();
    }
  };

  target.addEventListener('touchstart', onTouchStart, { passive: true });
  target.addEventListener('touchend', onTouchEnd, { passive: true });

  return () => {
    target.removeEventListener('touchstart', onTouchStart);
    target.removeEventListener('touchend', onTouchEnd);
  };
}
