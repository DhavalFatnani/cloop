"use client";

import { useEffect, useState } from "react";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";

/** Dev-only overlay for query/mutation activity. Toggle with ⌘⇧P. */
export function PerfOverlay() {
  const [visible, setVisible] = useState(false);
  const fetching = useIsFetching();
  const mutating = useIsMutating();

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() === "p" &&
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey
      ) {
        event.preventDefault();
        setVisible((current) => !current);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  if (process.env.NODE_ENV !== "development" || !visible) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-3 left-3 z-[9999] rounded-lg border border-border bg-surface/95 px-3 py-2 font-mono text-caption text-ink shadow-popover backdrop-blur-sm">
      <p className="text-ink-muted">Perf (⌘⇧P)</p>
      <p>fetching: {fetching}</p>
      <p>mutating: {mutating}</p>
    </div>
  );
}
