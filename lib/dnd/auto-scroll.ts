"use client";

import { useCallback, useEffect, useRef } from "react";
import type { DragMoveEvent } from "@dnd-kit/core";

const EDGE_THRESHOLD = 48;
const MAX_SCROLL_SPEED = 18;

function findScrollableParent(start: Element | null): HTMLElement | null {
  let node = start?.parentElement ?? null;
  while (node) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" ||
        overflowY === "scroll" ||
        overflowY === "overlay") &&
      node.scrollHeight > node.clientHeight + 1
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return document.scrollingElement as HTMLElement | null;
}

function pointerY(event: DragMoveEvent): number | null {
  const { activatorEvent, delta } = event;
  if (
    activatorEvent instanceof MouseEvent ||
    activatorEvent instanceof PointerEvent
  ) {
    return activatorEvent.clientY + delta.y;
  }
  return null;
}

/** Scroll the nearest scrollable parent when the pointer nears top/bottom edges during drag. */
export function useEdgeAutoScroll(active: boolean) {
  const scrollElRef = useRef<HTMLElement | null>(null);
  const velocityRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const stopAutoScroll = useCallback(() => {
    velocityRef.current = 0;
    scrollElRef.current = null;
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const tick = useCallback(function run() {
    const el = scrollElRef.current;
    const velocity = velocityRef.current;
    if (!el || velocity === 0) {
      rafRef.current = null;
      return;
    }
    el.scrollTop += velocity;
    rafRef.current = requestAnimationFrame(run);
  }, []);

  const onDragMove = useCallback(
    (event: DragMoveEvent) => {
      if (!active) return;

      const y = pointerY(event);
      if (y == null) return;

      const activeNode = document.querySelector(
        `[data-task-id="${String(event.active.id)}"]`,
      );
      const scrollEl =
        scrollElRef.current ??
        findScrollableParent(activeNode ?? document.body);
      if (!scrollEl) {
        stopAutoScroll();
        return;
      }
      scrollElRef.current = scrollEl;

      const rect = scrollEl.getBoundingClientRect();
      const distanceTop = y - rect.top;
      const distanceBottom = rect.bottom - y;

      let velocity = 0;
      if (distanceTop < EDGE_THRESHOLD && distanceTop >= 0) {
        const intensity = 1 - distanceTop / EDGE_THRESHOLD;
        velocity = -Math.ceil(MAX_SCROLL_SPEED * intensity);
      } else if (distanceBottom < EDGE_THRESHOLD && distanceBottom >= 0) {
        const intensity = 1 - distanceBottom / EDGE_THRESHOLD;
        velocity = Math.ceil(MAX_SCROLL_SPEED * intensity);
      }

      velocityRef.current = velocity;

      if (velocity !== 0 && rafRef.current == null) {
        rafRef.current = requestAnimationFrame(tick);
      }
      if (velocity === 0 && rafRef.current != null) {
        stopAutoScroll();
      }
    },
    [active, stopAutoScroll, tick],
  );

  useEffect(() => {
    if (!active) stopAutoScroll();
    return stopAutoScroll;
  }, [active, stopAutoScroll]);

  return { onDragMove, stopAutoScroll };
}
