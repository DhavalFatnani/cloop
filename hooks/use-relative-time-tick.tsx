"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const MinuteTickContext = createContext(0);

/**
 * Runs ONE interval for the whole app and broadcasts a tick. Rows subscribe via
 * {@link useRelativeTimeTick} instead of each spinning up their own interval,
 * so an N-row list costs one timer rather than N.
 */
export function MinuteTickProvider({
  children,
  intervalMs = 60_000,
}: {
  children: ReactNode;
  intervalMs?: number;
}) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((value) => value + 1);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return (
    <MinuteTickContext.Provider value={tick}>
      {children}
    </MinuteTickContext.Provider>
  );
}

/** Subscribe to the shared minute tick so relative date chips stay fresh. */
export function useRelativeTimeTick(): number {
  return useContext(MinuteTickContext);
}
