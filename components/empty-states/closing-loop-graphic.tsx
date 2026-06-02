"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { spring } from "@/lib/motion";

type ClosingLoopGraphicProps = {
  className?: string;
  /** 0 = open arc, 1 = fully closed ring */
  closed?: number;
  size?: number;
};

export function ClosingLoopGraphic({
  className,
  closed = 0.85,
  size = 88,
}: ClosingLoopGraphicProps) {
  const reduceMotion = useReducedMotion();
  const stroke = size * 0.055;
  const radius = (size - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = circumference * (1 - closed);

  const ring = (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="text-accent"
      aria-hidden
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${circumference - gap} ${gap}`}
        strokeDashoffset={circumference * 0.125}
        className="opacity-90"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius * 0.72}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke * 0.45}
        strokeLinecap="round"
        className="opacity-25"
      />
    </svg>
  );

  if (reduceMotion) {
    return (
      <div className={cn("relative flex items-center justify-center", className)}>
        {ring}
      </div>
    );
  }

  return (
    <motion.div
      className={cn("relative flex items-center justify-center", className)}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={spring.gentle}
    >
      <motion.div
        animate={{ rotate: [0, 4, -2, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        {ring}
      </motion.div>
      <motion.span
        className="pointer-events-none absolute inset-0 rounded-full bg-accent/10 blur-xl"
        animate={{ scale: [0.85, 1.05, 0.85], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.div>
  );
}
