"use client";

import { useRef } from "react";

const SWIPE_THRESHOLD = 72;

type UseSwipeTaskRowOptions = {
  enabled: boolean;
  onSwipeRight: () => void;
  onSwipeLeft: () => void;
};

/** Mobile swipe gestures: right = complete, left = snooze/reschedule. */
export function useSwipeTaskRow({
  enabled,
  onSwipeRight,
  onSwipeLeft,
}: UseSwipeTaskRowOptions) {
  const startX = useRef(0);
  const startY = useRef(0);
  const tracking = useRef(false);

  return {
    onTouchStart(event: React.TouchEvent) {
      if (!enabled) return;
      const touch = event.touches[0];
      if (!touch) return;
      startX.current = touch.clientX;
      startY.current = touch.clientY;
      tracking.current = true;
    },
    onTouchEnd(event: React.TouchEvent) {
      if (!enabled || !tracking.current) return;
      tracking.current = false;
      const touch = event.changedTouches[0];
      if (!touch) return;

      const deltaX = touch.clientX - startX.current;
      const deltaY = touch.clientY - startY.current;

      if (
        Math.abs(deltaX) < SWIPE_THRESHOLD ||
        Math.abs(deltaX) < Math.abs(deltaY)
      ) {
        return;
      }

      if (deltaX > 0) onSwipeRight();
      else onSwipeLeft();
    },
    onTouchCancel() {
      tracking.current = false;
    },
  };
}
