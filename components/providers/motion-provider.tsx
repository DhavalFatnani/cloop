"use client";

import { MotionConfig } from "motion/react";
import { useReducedMotion } from "motion/react";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <MotionConfig
      reducedMotion={prefersReducedMotion ? "always" : "never"}
      transition={
        prefersReducedMotion
          ? { duration: 0.08 }
          : { type: "spring", stiffness: 520, damping: 36, mass: 0.8 }
      }
    >
      {children}
    </MotionConfig>
  );
}
