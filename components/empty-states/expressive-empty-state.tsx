"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  CalendarIcon,
  FilterIcon,
  FolderOpenIcon,
  SearchIcon,
  SparklesIcon,
  SunIcon,
} from "lucide-react";
import { ClosingLoopGraphic } from "@/components/empty-states/closing-loop-graphic";
import { fadeInUp, spring, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ExpressiveEmptyVariant =
  | "inbox-zero"
  | "today-complete"
  | "nothing-scheduled"
  | "empty-project"
  | "no-search-results"
  | "no-filter-matches";

type ExpressiveEmptyStateProps = {
  variant: ExpressiveEmptyVariant;
  action?: React.ReactNode;
  className?: string;
};

const COPY: Record<
  ExpressiveEmptyVariant,
  { title: string; description: string }
> = {
  "inbox-zero": {
    title: "All loops closed",
    description:
      "Your inbox is clear. Capture new tasks anytime — they'll wait here until you're ready.",
  },
  "today-complete": {
    title: "Today is clear",
    description:
      "Every loop for today is closed. Rest, refocus, or get ahead on tomorrow.",
  },
  "nothing-scheduled": {
    title: "Nothing scheduled",
    description:
      "Tasks with due dates land here. Set a due date on any task to plan your day.",
  },
  "empty-project": {
    title: "A blank canvas",
    description:
      "This project is ready for its first task. Add sections to organize as you grow.",
  },
  "no-search-results": {
    title: "No matches found",
    description:
      "Try different keywords, check spelling, or search in another workspace.",
  },
  "no-filter-matches": {
    title: "Nothing matches this view",
    description:
      "Adjust filters or create a task that fits — your saved view will pick it up.",
  },
};

function VariantGraphic({ variant }: { variant: ExpressiveEmptyVariant }) {
  const reduceMotion = useReducedMotion();

  switch (variant) {
    case "inbox-zero":
      return <ClosingLoopGraphic closed={1} size={96} />;
    case "today-complete":
      return (
        <div className="relative">
          <ClosingLoopGraphic closed={1} size={88} />
          {!reduceMotion ? (
            <motion.span
              className="absolute -right-1 -top-1 text-accent"
              initial={{ opacity: 0, scale: 0.5, rotate: -20 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ ...spring.pop, delay: 0.2 }}
            >
              <SunIcon className="size-5" strokeWidth={1.5} />
            </motion.span>
          ) : (
            <SunIcon
              className="absolute -right-1 -top-1 size-5 text-accent"
              strokeWidth={1.5}
            />
          )}
        </div>
      );
    case "nothing-scheduled":
      return (
        <div className="relative flex size-20 items-center justify-center rounded-2xl border border-dashed border-border/80 bg-surface/80">
          <CalendarIcon className="size-8 text-ink-muted" strokeWidth={1.25} />
          {!reduceMotion ? (
            <motion.span
              className="absolute inset-2 rounded-xl border border-accent/20"
              animate={{ opacity: [0.2, 0.55, 0.2] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            />
          ) : null}
        </div>
      );
    case "empty-project":
      return (
        <div className="relative flex size-20 items-center justify-center rounded-2xl border border-border/80 bg-surface shadow-sm">
          <FolderOpenIcon className="size-9 text-accent" strokeWidth={1.25} />
          {!reduceMotion ? (
            <motion.span
              className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full bg-accent-subtle text-accent"
              animate={{ y: [0, -3, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            >
              <SparklesIcon className="size-3.5" strokeWidth={1.5} />
            </motion.span>
          ) : null}
        </div>
      );
    case "no-search-results":
      return (
        <div className="relative">
          <ClosingLoopGraphic closed={0.55} size={84} />
          <SearchIcon
            className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.5}
          />
        </div>
      );
    case "no-filter-matches":
      return (
        <div className="relative">
          <ClosingLoopGraphic closed={0.4} size={84} />
          <FilterIcon
            className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.5}
          />
        </div>
      );
  }
}

export function ExpressiveEmptyState({
  variant,
  action,
  className,
}: ExpressiveEmptyStateProps) {
  const reduceMotion = useReducedMotion();
  const copy = COPY[variant];
  const Container = reduceMotion ? "div" : motion.div;

  return (
    <Container
      {...(!reduceMotion
        ? {
            variants: staggerContainer,
            initial: "hidden",
            animate: "visible",
          }
        : {})}
      className={cn(
        "cloop-atmosphere cloop-grain relative overflow-hidden rounded-2xl border border-border/60 px-6 py-16 text-center",
        className,
      )}
    >
      <div className="relative z-10 flex flex-col items-center gap-4">
        {reduceMotion ? (
          <VariantGraphic variant={variant} />
        ) : (
          <motion.div variants={fadeInUp}>
            <VariantGraphic variant={variant} />
          </motion.div>
        )}

        <div className="max-w-sm space-y-1.5">
          {reduceMotion ? (
            <>
              <h2 className="font-display text-h2 text-ink">{copy.title}</h2>
              <p className="text-small text-ink-muted">{copy.description}</p>
            </>
          ) : (
            <>
              <motion.h2
                variants={fadeInUp}
                className="font-display text-h2 text-ink"
              >
                {copy.title}
              </motion.h2>
              <motion.p
                variants={fadeInUp}
                className="text-small text-ink-muted"
              >
                {copy.description}
              </motion.p>
            </>
          )}
        </div>

        {action ? (
          reduceMotion ? (
            <div className="pt-1">{action}</div>
          ) : (
            <motion.div variants={fadeInUp} className="pt-1">
              {action}
            </motion.div>
          )
        ) : null}
      </div>
    </Container>
  );
}
