"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { XIcon } from "lucide-react";
import { FocusAmbientBackground } from "@/components/focus/focus-ambient-background";
import { IconButton } from "@/components/ui/icon-button";

export function FocusShell({
  label,
  onClose,
  onEndSession,
  children,
  intensity = 1,
}: {
  label: string;
  onClose: () => void;
  onEndSession?: () => void;
  children: ReactNode;
  intensity?: number;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      role="dialog"
      aria-modal
      aria-label="Focus mode"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.25 }}
      className="fixed inset-0 z-100 flex flex-col"
    >
      <FocusAmbientBackground intensity={intensity} />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between px-5 py-4 sm:px-8">
          <p className="text-caption font-medium tracking-[0.12em] text-ink-muted uppercase">
            {label}
          </p>
          <div className="flex items-center gap-2">
            {onEndSession ? (
              <button
                type="button"
                onClick={onEndSession}
                className="rounded-md px-2.5 py-1 text-caption text-ink-muted transition-colors hover:bg-surface/60 hover:text-ink"
              >
                End session
              </button>
            ) : null}
            <IconButton
              variant="ghost"
              aria-label="Close focus mode"
              title="Close"
              onClick={onClose}
            >
              <XIcon className="size-4" strokeWidth={1.5} />
            </IconButton>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </motion.div>
  );
}
