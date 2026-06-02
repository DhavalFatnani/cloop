"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  BarChart3Icon,
  CheckCircle2Icon,
  FlameIcon,
  RewindIcon,
  TimerIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useInsights } from "@/hooks/use-insights";
import { useWorkspaces } from "@/hooks/use-workspaces";
import type { WorkspaceInsights } from "@/lib/tasks/insights";
import { cn } from "@/lib/utils";
import styles from "./rewind-view.module.css";

function formatFocusMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder > 0 ? `${hours} hours ${remainder} min` : `${hours} hours`;
}

function monthLabel() {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function HighlightStat({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("text-center", className)}>
      <p className="font-display text-[clamp(2.5rem,8vw,4.5rem)] leading-none tracking-tight text-ink tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-caption font-medium tracking-wide text-ink-muted uppercase">
        {label}
      </p>
    </div>
  );
}

function RewindSections({ insights }: { insights: WorkspaceInsights }) {
  const thirtyDayCompletions = insights.completionsByDay.reduce(
    (sum, d) => sum + d.count,
    0,
  );
  const topProject = [...insights.completionsByProject].sort(
    (a, b) => b.count - a.count,
  )[0];
  const busiestDay = [...insights.completionsByDay].sort(
    (a, b) => b.count - a.count,
  )[0];

  return (
    <div className="space-y-[min(80vh,32rem)] pb-32">
      <section
        className={cn(
          styles.rewindSection,
          "flex min-h-[70vh] flex-col items-center justify-center px-6 text-center",
        )}
      >
        <RewindIcon
          className="mb-6 size-12 text-accent"
          strokeWidth={1.25}
          aria-hidden
        />
        <p className="text-caption font-medium tracking-[0.2em] text-accent uppercase">
          Cloop Rewind
        </p>
        <h2
          className={cn(
            styles.rewindHeadline,
            "mt-4 max-w-3xl font-display text-[clamp(2.25rem,10vw,5rem)] leading-[1.05] text-ink",
          )}
        >
          Your month in tasks
        </h2>
        <p className="mt-6 max-w-md text-body text-ink-muted">{monthLabel()}</p>
      </section>

      <section
        className={cn(
          styles.rewindSection,
          "mx-auto flex max-w-2xl min-h-[50vh] flex-col items-center justify-center px-6",
        )}
      >
        <HighlightStat
          value={String(insights.totalCompleted)}
          label="Loops closed"
        />
        <p className="mt-8 max-w-sm text-center text-small text-ink-muted">
          Every completion is a loop you closed. That&apos;s the whole game.
        </p>
      </section>

      <section
        className={cn(
          styles.rewindSection,
          "mx-auto grid max-w-3xl min-h-[50vh] grid-cols-1 items-center gap-12 px-6 sm:grid-cols-2",
        )}
      >
        <HighlightStat
          value={String(thirtyDayCompletions)}
          label="Last 30 days"
        />
        <HighlightStat
          value={
            insights.streakDays > 0 ? String(insights.streakDays) : "—"
          }
          label="Day streak"
        />
      </section>

      <section
        className={cn(
          styles.rewindSection,
          "mx-auto flex max-w-2xl min-h-[45vh] flex-col items-center justify-center gap-6 px-6 text-center",
        )}
      >
        <TimerIcon className="size-10 text-accent" strokeWidth={1.5} />
        <p className="font-display text-h1 text-ink">
          {formatFocusMinutes(insights.focusMinutes)}
        </p>
        <p className="text-small text-ink-muted">
          Estimated focus from completed task durations
        </p>
      </section>

      {busiestDay && busiestDay.count > 0 ? (
        <section
          className={cn(
            styles.rewindSection,
            "mx-auto max-w-xl min-h-[40vh] px-6 text-center",
          )}
        >
          <p className="text-caption text-ink-muted uppercase tracking-wide">
            Busiest day
          </p>
          <p className="mt-4 font-display text-h1 tabular-nums text-ink">
            {new Date(`${busiestDay.date}T12:00:00`).toLocaleDateString(
              undefined,
              { weekday: "long", month: "long", day: "numeric" },
            )}
          </p>
          <p className="mt-2 text-body text-accent tabular-nums">
            {busiestDay.count} completion{busiestDay.count === 1 ? "" : "s"}
          </p>
        </section>
      ) : null}

      {topProject && topProject.count > 0 ? (
        <section
          className={cn(
            styles.rewindSection,
            "mx-auto max-w-xl min-h-[40vh] px-6 text-center",
          )}
        >
          <CheckCircle2Icon
            className="mx-auto mb-4 size-8 text-accent"
            strokeWidth={1.5}
          />
          <p className="font-display text-h2 text-ink">
            {topProject.projectId ? "Your top project" : "Inbox hero"}
          </p>
          <p className="mt-2 text-h3 tabular-nums text-accent">
            {topProject.count} closed
          </p>
        </section>
      ) : null}

      <section
        className={cn(
          styles.rewindSection,
          "mx-auto flex max-w-lg min-h-[50vh] flex-col items-center justify-center px-6 text-center",
        )}
      >
        <FlameIcon className="mb-4 size-10 text-warning" strokeWidth={1.5} />
        <p className="font-display text-h2 text-ink">
          {insights.totalOpen} still open
        </p>
        <p className="mt-3 text-small text-ink-muted">
          The loops waiting for you next.
        </p>
        <Button className="mt-8" render={<Link href="/insights" />}>
          <BarChart3Icon className="size-4" strokeWidth={1.5} />
          Full dashboard
        </Button>
      </section>
    </div>
  );
}

export function RewindView() {
  const { activeWorkspaceId } = useWorkspaces();
  const { insights, isLoading, isError } = useInsights(activeWorkspaceId);

  return (
    <div className="-mx-6 -mt-6 min-h-[calc(100dvh-3rem)] bg-paper">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border/60 bg-paper/80 px-6 py-3 backdrop-blur-sm">
        <Link
          href="/insights"
          className="text-caption text-ink-muted transition-colors hover:text-accent"
        >
          ← Insights
        </Link>
        <span className="font-display text-caption tracking-wide text-ink-muted">
          Rewind
        </span>
        <span className="w-16" aria-hidden />
      </div>

      {isLoading ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6">
          <Skeleton className="h-12 w-48" />
          <Skeleton className="h-8 w-64" />
        </div>
      ) : isError || !insights ? (
        <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
          <p className="font-display text-h2 text-ink">Rewind unavailable</p>
          <p className="mt-2 text-small text-ink-muted">
            Load insights first, then scroll through your month.
          </p>
          <Button className="mt-6" render={<Link href="/insights" />}>
            Go to Insights
          </Button>
        </div>
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="cloop-atmosphere pointer-events-none fixed inset-0 opacity-40"
            aria-hidden
          />
          <RewindSections insights={insights} />
        </>
      )}
    </div>
  );
}
