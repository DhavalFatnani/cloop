"use client";

import { motion, useReducedMotion } from "motion/react";
import { CheckIcon } from "lucide-react";
import { duration, ease, spring, reducedMotionTransition } from "@/lib/motion";
import { unlockCelebrationAudio } from "@/lib/celebrate/sound";
import { cn } from "@/lib/utils";

type LoopCheckboxProps = {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
};

const RING_SIZE = 18;
const STROKE = 1.5;
const RADIUS = (RING_SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function LoopCheckbox({
  checked,
  onCheckedChange,
  disabled,
  className,
  "aria-label": ariaLabel = "Complete task",
}: LoopCheckboxProps) {
  const reduceMotion = useReducedMotion();

  function handleClick() {
    if (disabled) return;
    if (!checked) {
      void unlockCelebrationAudio();
    }
    onCheckedChange?.(!checked);

    if (!checked && typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(8);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      handleClick();
    }
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative inline-flex size-[22px] shrink-0 items-center justify-center rounded-full",
        "focus-visible:ring-3 focus-visible:ring-accent/40 focus-visible:outline-none",
        "disabled:pointer-events-none disabled:opacity-40",
        className,
      )}
    >
      <motion.svg
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        animate={{ scale: checked ? [1, 1.12, 1] : 1 }}
        transition={
          reduceMotion
            ? reducedMotionTransition
            : checked
              ? {
                  duration: duration.base,
                  times: [0, 0.4, 1],
                  ease: ease.emphasized,
                }
              : spring.snappy
        }
      >
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RADIUS}
          fill="none"
          className="stroke-border-strong"
          strokeWidth={STROKE}
        />
        <motion.circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RADIUS}
          fill="none"
          className="stroke-accent"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={false}
          animate={{
            strokeDashoffset: checked ? 0 : CIRCUMFERENCE * 0.25,
            opacity: checked ? 1 : 0.6,
          }}
          transition={reduceMotion ? reducedMotionTransition : spring.pop}
          transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
        />
      </motion.svg>
      <motion.span
        className="pointer-events-none absolute inset-0 flex items-center justify-center text-accent"
        initial={false}
        animate={{
          opacity: checked ? 1 : 0,
          scale: checked ? 1 : 0.5,
        }}
        transition={spring.pop}
      >
        <CheckIcon className="size-3" strokeWidth={2.5} />
      </motion.span>
    </button>
  );
}
