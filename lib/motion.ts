import type { Transition, Variants } from "motion/react";

export const duration = {
  instant: 0.08,
  fast: 0.14,
  base: 0.2,
  slow: 0.32,
  slower: 0.48,
} as const;

export const ease = {
  standard: [0.2, 0, 0, 1] as const,
  emphasized: [0.3, 0, 0, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
};

export const spring = {
  snappy: { type: "spring" as const, stiffness: 520, damping: 36, mass: 0.8 },
  smooth: { type: "spring" as const, stiffness: 320, damping: 34 },
  gentle: { type: "spring" as const, stiffness: 180, damping: 26 },
  pop: { type: "spring" as const, stiffness: 600, damping: 22 },
};

export const stagger = {
  fast: 0.03,
  base: 0.04,
} as const;

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: duration.base, ease: ease.standard },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: duration.fast, ease: ease.exit },
  },
};

export const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: spring.snappy,
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: duration.fast, ease: ease.exit },
  },
};

export const listItem: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: index * stagger.base,
      duration: duration.base,
      ease: ease.standard,
    },
  }),
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: duration.fast, ease: ease.exit },
  },
};

export const sheetFromRight: Variants = {
  hidden: { opacity: 0, x: 24 },
  visible: {
    opacity: 1,
    x: 0,
    transition: spring.smooth,
  },
  exit: {
    opacity: 0,
    x: 16,
    transition: { duration: duration.base, ease: ease.exit },
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: stagger.base, delayChildren: 0.04 },
  },
};

export const pressableTransition: Transition = spring.snappy;

export const reducedMotionTransition: Transition = {
  duration: duration.instant,
};
