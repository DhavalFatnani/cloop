"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  CheckCircle2Icon,
  CircleIcon,
  SkipForwardIcon,
  TargetIcon,
  TrendingUpIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatFocusDuration,
  getFocusLifetimeStats,
  getFocusSessionHistory,
} from "@/lib/focus/session-history";
import type { FocusSessionRecord } from "@/lib/focus/types";
import { openFocusSetup } from "@/stores/focus-mode-store";
import { fadeInUp, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

function formatSessionDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp));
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
        "rounded-xl border px-4 py-4",
        highlight
          ? "border-accent/30 bg-accent-subtle/40"
          : "border-border bg-surface",
      )}
    >
      <p className="text-caption text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-h2 tabular-nums text-ink">{value}</p>
    </div>
  );
}

function SessionCard({ session }: { session: FocusSessionRecord }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-caption text-ink-muted">
            {formatSessionDate(session.startedAt)}
          </p>
          <p className="mt-1 font-display text-h3 text-ink">
            {session.completedCount} of {session.plannedCount} completed
          </p>
          <p className="mt-1 text-small text-ink-muted">
            {formatFocusDuration(session.focusDurationMs)} focused ·{" "}
            {session.skippedCount} skipped
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-caption font-medium tabular-nums",
              session.completionRate >= 80
                ? "bg-accent-subtle text-accent"
                : session.completionRate >= 50
                  ? "bg-warning-soft text-warning"
                  : "bg-surface-elevated text-ink-muted",
            )}
          >
            {session.completionRate}%
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded ? "Hide" : "Details"}
          </Button>
        </div>
      </div>

      {expanded ? (
        <ul className="mt-4 space-y-2 border-t border-border pt-4">
          {session.taskTitles.map((task) => (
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
      ) : null}
    </article>
  );
}

export function FocusHistoryPage() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const sessions = hydrated ? getFocusSessionHistory() : [];
  const stats = hydrated
    ? getFocusLifetimeStats()
    : {
        totalSessions: 0,
        totalTasksPlanned: 0,
        totalTasksCompleted: 0,
        totalFocusMinutes: 0,
        averageCompletionRate: 0,
        recentSessions: [],
      };

  const last7 = sessions.filter(
    (session) => session.startedAt >= Date.now() - 7 * 24 * 60 * 60 * 1000,
  );

  const weekCompletionRate =
    last7.length > 0
      ? Math.round(
          last7.reduce((sum, session) => sum + session.completionRate, 0) /
            last7.length,
        )
      : 0;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-caption font-medium tracking-wide text-accent uppercase">
            Focus
          </p>
          <h1 className="font-display text-h1 text-ink">Focus history</h1>
          <p className="mt-2 max-w-lg text-small text-ink-muted">
            Track how your planned sessions compare to what you actually
            finished. History is stored locally on this device.
          </p>
        </div>
        <Button onClick={openFocusSetup}>
          <TargetIcon className="size-4" strokeWidth={1.5} />
          Start focus session
        </Button>
      </header>

      {stats.totalSessions === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface/50 px-6 py-16 text-center">
          <TargetIcon
            className="mx-auto mb-4 size-10 text-ink-muted"
            strokeWidth={1.5}
          />
          <h2 className="font-display text-h2 text-ink">No sessions yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-small text-ink-muted">
            Start a focus session, pick tasks you want to complete, and your
            hit rate and duration will show up here.
          </p>
          <Button className="mt-6" onClick={openFocusSetup}>
            Plan your first session
          </Button>
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-8"
        >
          <motion.div
            variants={fadeInUp}
            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          >
            <StatCard
              label="Sessions"
              value={String(stats.totalSessions)}
              highlight
            />
            <StatCard
              label="Tasks done"
              value={String(stats.totalTasksCompleted)}
            />
            <StatCard
              label="Time focused"
              value={formatFocusDuration(stats.totalFocusMinutes * 60_000)}
            />
            <StatCard
              label="Avg hit rate"
              value={`${stats.averageCompletionRate}%`}
            />
          </motion.div>

          {last7.length > 0 ? (
            <motion.div
              variants={fadeInUp}
              className="flex items-center gap-3 rounded-xl border border-border/70 bg-accent-subtle/25 px-4 py-3"
            >
              <TrendingUpIcon className="size-5 shrink-0 text-accent" />
              <p className="text-small text-ink-secondary">
                Last 7 days: {last7.length} sessions · {weekCompletionRate}%
                average completion
              </p>
            </motion.div>
          ) : null}

          <motion.section variants={fadeInUp} className="space-y-3">
            <h2 className="text-caption font-medium tracking-wide text-ink-muted uppercase">
              Recent sessions
            </h2>
            <div className="space-y-3">
              {sessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          </motion.section>
        </motion.div>
      )}

      <p className="mt-8 text-center text-caption text-ink-muted">
        Open from any task with{" "}
        <span className="text-ink-secondary">Focus</span> in the detail sheet, or
        use the header{" "}
        <Link href="/focus" className="text-accent hover:underline">
          Focus
        </Link>{" "}
        button to plan a multi-task session.
      </p>
    </div>
  );
}
