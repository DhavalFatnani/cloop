"use client";

import { XIcon } from "lucide-react";
import { motion } from "motion/react";
import { cva, type VariantProps } from "class-variance-authority";
import { popIn } from "@/lib/motion";
import { cn } from "@/lib/utils";

const chipVariants = cva(
  "relative inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 text-small font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-accent/40 focus-visible:outline-none",
  {
    variants: {
      variant: {
        soft: "",
        solid: "border-transparent text-accent-foreground",
        outline: "bg-transparent",
      },
      tone: {
        default: "",
        accent: "",
        success: "",
        warning: "",
        danger: "",
        info: "",
        priority1: "",
        priority2: "",
        priority3: "",
        priority4: "",
        energyLow: "",
        energyMedium: "",
        energyHigh: "",
      },
      size: {
        sm: "h-5 px-1.5 text-caption",
        md: "h-6 px-2 text-small",
      },
      interactive: {
        true: "cursor-pointer pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3",
        false: "",
      },
      selected: {
        true: "ring-2 ring-accent/30",
        false: "",
      },
    },
    compoundVariants: [
      {
        variant: "soft",
        tone: "default",
        className: "border-transparent bg-muted text-ink-secondary",
      },
      {
        variant: "soft",
        tone: "accent",
        className: "border-transparent bg-accent-subtle text-accent",
      },
      {
        variant: "soft",
        tone: "success",
        className: "border-transparent bg-success-soft text-success",
      },
      {
        variant: "soft",
        tone: "warning",
        className: "border-transparent bg-warning-soft text-warning",
      },
      {
        variant: "soft",
        tone: "danger",
        className: "border-transparent bg-danger-soft text-danger",
      },
      {
        variant: "soft",
        tone: "info",
        className: "border-transparent bg-info-soft text-info",
      },
      {
        variant: "soft",
        tone: "priority1",
        className: "border-transparent bg-danger-soft text-priority-1",
      },
      {
        variant: "soft",
        tone: "priority2",
        className: "border-transparent bg-warning-soft text-priority-2",
      },
      {
        variant: "soft",
        tone: "priority3",
        className: "border-transparent bg-info-soft text-priority-3",
      },
      {
        variant: "soft",
        tone: "priority4",
        className: "border-transparent bg-muted text-priority-4",
      },
      {
        variant: "soft",
        tone: "energyLow",
        className: "border-transparent bg-info-soft text-energy-low",
      },
      {
        variant: "soft",
        tone: "energyMedium",
        className: "border-transparent bg-success-soft text-energy-medium",
      },
      {
        variant: "soft",
        tone: "energyHigh",
        className: "border-transparent bg-warning-soft text-energy-high",
      },
      {
        variant: "solid",
        tone: "accent",
        className: "bg-accent",
      },
      {
        variant: "outline",
        tone: "default",
        className: "border-border text-ink-secondary",
      },
    ],
    defaultVariants: {
      variant: "soft",
      tone: "default",
      size: "md",
      interactive: false,
      selected: false,
    },
  },
);

type ChipProps = VariantProps<typeof chipVariants> & {
  className?: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  dot?: boolean;
  removable?: boolean;
  onRemove?: () => void;
  onClick?: () => void;
};

export function Chip({
  className,
  variant,
  tone,
  size,
  selected,
  children,
  icon,
  dot,
  removable,
  onRemove,
  onClick,
}: ChipProps) {
  const Comp = onClick ? "button" : "span";

  return (
    <motion.span
      variants={popIn}
      initial="hidden"
      animate="visible"
      exit="exit"
      layout
    >
      <Comp
        type={onClick ? "button" : undefined}
        onClick={onClick}
        className={cn(
          chipVariants({ variant, tone, size, interactive: !!onClick, selected }),
          className,
        )}
      >
        {dot && (
          <span className="size-1.5 shrink-0 rounded-full bg-current opacity-80" />
        )}
        {icon}
        {children}
        {removable && (
          <button
            type="button"
            aria-label="Remove"
            onClick={(event) => {
              event.stopPropagation();
              onRemove?.();
            }}
            className="ml-0.5 rounded-full p-0.5 opacity-60 hover:opacity-100"
          >
            <XIcon className="size-3" />
          </button>
        )}
      </Comp>
    </motion.span>
  );
}

export function PriorityChip({
  priority,
  ...props
}: Omit<ChipProps, "tone" | "children"> & { priority: 1 | 2 | 3 | 4 }) {
  const tone = (
    {
      1: "priority1",
      2: "priority2",
      3: "priority3",
      4: "priority4",
    } as const
  )[priority];

  return (
    <Chip tone={tone} variant="soft" {...props}>
      P{priority}
    </Chip>
  );
}

export function EnergyChip({
  energy,
  ...props
}: Omit<ChipProps, "tone" | "children"> & {
  energy: "low" | "medium" | "high";
}) {
  const tone = (
    {
      low: "energyLow",
      medium: "energyMedium",
      high: "energyHigh",
    } as const
  )[energy];

  return (
    <Chip tone={tone} variant="soft" {...props}>
      {energy}
    </Chip>
  );
}
