"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createPortal } from "react-dom";
import { ClosingLoopGraphic } from "@/components/empty-states/closing-loop-graphic";
import { LoopParticles } from "@/components/celebrate/loop-particles";
import { duration, spring } from "@/lib/motion";
import { useCelebrationStore } from "@/stores/celebration-store";

const AUTO_DISMISS_MS = 2800;

export function CelebrationOverlay() {
  const active = useCelebrationStore((state) => state.active);
  const dismiss = useCelebrationStore((state) => state.dismiss);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(dismiss, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [active, dismiss]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {active ? (
        <motion.div
          key={active.dedupeKey}
          className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: duration.fast }}
          aria-live="polite"
          role="status"
        >
          <div
            aria-hidden
            className="absolute inset-0 bg-paper/55 backdrop-blur-[2px]"
          />

          <div aria-hidden className="absolute inset-0">
            <LoopParticles active={!!active} className="h-full w-full" />
          </div>

          <motion.div
            className="relative z-10 flex max-w-sm flex-col items-center gap-4 px-8 text-center"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.88, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -8 }}
            transition={reduceMotion ? { duration: duration.instant } : spring.pop}
          >
            {!reduceMotion ? (
              <>
                <motion.span
                  className="absolute -inset-8 rounded-full border border-accent/30"
                  initial={{ scale: 0.6, opacity: 0.8 }}
                  animate={{ scale: 1.35, opacity: 0 }}
                  transition={{ duration: 0.9, ease: "easeOut" }}
                />
                <motion.span
                  className="absolute -inset-4 rounded-full border border-accent/20"
                  initial={{ scale: 0.75, opacity: 0.7 }}
                  animate={{ scale: 1.15, opacity: 0 }}
                  transition={{ duration: 0.7, ease: "easeOut", delay: 0.05 }}
                />
              </>
            ) : null}

            <ClosingLoopGraphic closed={1} size={104} />

            <div className="space-y-1">
              <p className="font-display text-h2 text-ink">{active.title}</p>
              {active.subtitle ? (
                <p className="text-small text-ink-muted">{active.subtitle}</p>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
