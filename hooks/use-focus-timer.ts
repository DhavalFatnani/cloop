"use client";

import { useCallback, useEffect, useState } from "react";

const WORK_MS = 25 * 60 * 1000;
const BREAK_MS = 5 * 60 * 1000;

export type FocusPhase = "work" | "break";

export function formatFocusTime(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function useFocusTimer() {
  const [phase, setPhase] = useState<FocusPhase>("work");
  const [remainingMs, setRemainingMs] = useState(WORK_MS);
  const [isRunning, setIsRunning] = useState(false);

  const durationMs = phase === "work" ? WORK_MS : BREAK_MS;

  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      setRemainingMs((current) => {
        if (current <= 1000) {
          setIsRunning(false);
          return 0;
        }
        return current - 1000;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  const start = useCallback(() => setIsRunning(true), []);
  const pause = useCallback(() => setIsRunning(false), []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setRemainingMs(durationMs);
  }, [durationMs]);

  const switchPhase = useCallback(
    (next: FocusPhase) => {
      setPhase(next);
      setIsRunning(false);
      setRemainingMs(next === "work" ? WORK_MS : BREAK_MS);
    },
    [],
  );

  const progress = 1 - remainingMs / durationMs;

  return {
    phase,
    remainingMs,
    isRunning,
    progress,
    start,
    pause,
    reset,
    switchPhase,
    formatted: formatFocusTime(remainingMs),
  };
}
