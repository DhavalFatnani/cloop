"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  CheckCircle2Icon,
  CircleIcon,
  SkipForwardIcon,
  TrendingUpIcon,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { FocusShell } from "@/components/focus/focus-shell";
import { FocusSessionProgress } from "@/components/focus/focus-session-progress";
import {
  formatFocusDuration,
  getFocusLifetimeStats,
} from "@/lib/focus/session-history";
import { useFocusModeStore } from "@/stores/focus-mode-store";
import { fadeInUp, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

function rateLabel(rate: number) {
  if (rate >= 100) return "Perfect session";
  if (rate >= 80) return "Strong focus";
  if (rate >= 50) return "Solid progress";
  if (rate > 0) return "Partial win";
  return "Showed up";
}

function rateMessage(rate: number, completed: number, planned: number) {
  if (rate >= 100) {
    return "You closed every loop you set out to. That's the whole point.";
  }
  if (rate >= 50) {
    return `You finished ${completed} of ${planned}. The ones you skipped are still waiting — no judgment.`;
  }
  if (completed > 0) {
    return "Some progress beats none. Review what blocked the rest when you're ready.";
  }
  return "The session still counts — planning what to do is part of the work.";
}

export function FocusSummaryView({ onClose }: { onClose: () => void }) {
  const lastSession = useFocusModeStore((state) => state.lastSession);
  const lifetime = getFocusLifetimeStats();

  if (!lastSession) {
    return (
      <FocusShell label="Focus · Summary" onClose={onClose}>
        <div className="flex flex-1 items-center justify-center p-8">
          <Button onClick={onClose}>Close</Button>
        </div>
      </FocusShell>
    );
  }

  const { completedCount, plannedCount, completionRate, focusDurationMs } =
    lastSession;

  return (
    <FocusShell label="Focus · Session recap" onClose={onClose}>
      <div className="mx-auto flex w-full max-w-2xl min-h-0 flex-1 flex-col px-5 pb-8 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="flex flex-1 flex-col items-center gap-8 py-6"
        >
          <motion.div variants={fadeInUp} className="text-center">
            <p className="mb-2 text-caption font-medium tracking-[0.14em] text-accent uppercase">
              {rateLabel(completionRate)}
            </p>
            <h1 className="font-display text-h1 text-ink">Session complete</h1>
            <p className="mx-auto mt-3 max-w-md text-small text-ink-muted">
              {rateMessage(completionRate, completedCount, plannedCount)}
            </p>
          </motion.div>

          <motion.div variants={fadeInUp}>
            <FocusSessionProgress
              completed={completedCount}
              total={plannedCount}
              size={140}
            />
          </motion.div>

          <motion.div
            variants={fadeInUp}
            className="grid w-full grid-cols-3 gap-3"
          >
            <StatCard label="Hit rate" value={`${completionRate}%`} highlight />
            <StatCard
              label="Focused"
              value={formatFocusDuration(focusDurationMs)}
            />
            <StatCard label="Skipped" value={String(lastSession.skippedCount)} />
          </motion.div>

          <motion.div
            variants={fadeInUp}
            className="w-full rounded-xl border border-border bg-surface/60 p-4"
          >
            <h2 className="mb-3 text-caption font-medium tracking-wide text-ink-muted uppercase">
              Task breakdown
            </h2>
            <ul className="space-y-2">
              {lastSession.taskTitles.map((task) => (
                <li key={task.id} className="flex items-start gap-2 text-small">
                  {task.status === "completed" ? (
                    <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-accent" />
                  ) : task.status === "skipped" ? (
                    <SkipForwardIcon className="mt-0.5 size-4 shrink-0 text-ink-muted" />
                  ) : (
                    <CircleIcon className="mt-0.5 size-4 shrink-0 text-ink-muted" />
                  )}
                  <span
                    className={cn(
                      task.status === "completed" && "text-ink-muted line-through",
                      task.status === "skipped" && "text-ink-muted",
                    )}
                  >
                    {task.title}
                  </span>
                </li>
              ))}
            </ul>
          </motion.div>

          {lifetime.totalSessions > 1 ? (
            <motion.div
              variants={fadeInUp}
              className="flex w-full items-center gap-3 rounded-xl border border-border/70 bg-accent-subtle/30 px-4 py-3"
            >
              <TrendingUpIcon className="size-5 shrink-0 text-accent" />
              <p className="text-small text-ink-secondary">
                All time: {lifetime.totalSessions} sessions ·{" "}
                {lifetime.totalTasksCompleted} tasks completed ·{" "}
                {lifetime.averageCompletionRate}% average hit rate
              </p>
            </motion.div>
          ) : null}

          <motion.div variants={fadeInUp} className="flex flex-wrap justify-center gap-2">
            <Button size="lg" onClick={onClose}>
              Done
            </Button>
            <Link
              href="/focus"
              onClick={onClose}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              View focus history
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </FocusShell>
  );
}

function StatCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border px-3 py-4 text-center",
        highlight
          ? "border-accent/30 bg-accent-subtle/50"
          : "border-border bg-surface/50",
      )}
    >
      <p className="text-caption text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-h2 tabular-nums text-ink">{value}</p>
    </div>
  );
}
