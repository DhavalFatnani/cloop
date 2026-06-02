"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  BarChart3Icon,
  CheckCircle2Icon,
  CircleIcon,
  FlameIcon,
  RewindIcon,
  TimerIcon,
  ZapIcon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useInsights } from "@/hooks/use-insights";
import { useWorkspaces } from "@/hooks/use-workspaces";
import type { WorkspaceInsights } from "@/lib/tasks/insights";
import { fadeInUp, staggerContainer } from "@/lib/motion";
import { cn } from "@/lib/utils";

const ENERGY_KEYS = ["low", "medium", "high", "unset"] as const;

const ENERGY_STYLES: Record<
  (typeof ENERGY_KEYS)[number],
  { label: string; bar: string; text: string }
> = {
  low: { label: "Low", bar: "bg-info-soft", text: "text-energy-low" },
  medium: {
    label: "Medium",
    bar: "bg-success-soft",
    text: "text-energy-medium",
  },
  high: { label: "High", bar: "bg-warning-soft", text: "text-energy-high" },
  unset: {
    label: "Unset",
    bar: "bg-surface-elevated",
    text: "text-ink-muted",
  },
};

function formatFocusMinutes(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder > 0 ? `${hours}h ${remainder}m` : `${hours}h`;
}

function StatCard({
  label,
  value,
  icon: Icon,
  highlight = false,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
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
      <div className="flex items-center gap-2 text-caption text-ink-muted">
        <Icon className="size-3.5" strokeWidth={1.5} />
        <span>{label}</span>
      </div>
      <p className="mt-1 font-display text-h2 tabular-nums text-ink">{value}</p>
    </div>
  );
}

function CompletionsChart({
  data,
}: {
  data: WorkspaceInsights["completionsByDay"];
}) {
  const max = Math.max(1, ...data.map((d) => d.count));

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-small text-ink-muted">
        No completions in the last 30 days yet.
      </p>
    );
  }

  return (
    <div className="flex h-36 items-end gap-1 sm:gap-1.5">
      {data.map((point) => {
        const height = Math.round((point.count / max) * 100);
        const day = new Date(`${point.date}T12:00:00`);
        const label = day.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        });
        return (
          <div
            key={point.date}
            className="flex min-w-0 flex-1 flex-col items-center gap-1"
            title={`${label}: ${point.count}`}
          >
            <div className="flex h-28 w-full items-end justify-center">
              <motion.div
                className="w-full max-w-8 rounded-t-sm bg-accent"
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                style={{
                  height: `${Math.max(height, 4)}%`,
                  transformOrigin: "bottom",
                }}
                transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
              />
            </div>
            <span className="truncate text-[10px] tabular-nums text-ink-muted sm:text-caption">
              {day.getDate()}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function EnergyBreakdown({
  breakdown,
}: {
  breakdown: WorkspaceInsights["energyBreakdown"];
}) {
  const total = ENERGY_KEYS.reduce(
    (sum, key) => sum + (breakdown[key] ?? 0),
    0,
  );
  if (total === 0) {
    return (
      <p className="text-small text-ink-muted">No tasks in this workspace.</p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex h-3 overflow-hidden rounded-full bg-surface-elevated">
        {ENERGY_KEYS.map((key) => {
          const count = breakdown[key] ?? 0;
          if (count === 0) return null;
          const pct = (count / total) * 100;
          return (
            <div
              key={key}
              className={cn("h-full", ENERGY_STYLES[key].bar)}
              style={{ width: `${pct}%` }}
              title={`${ENERGY_STYLES[key].label}: ${count}`}
            />
          );
        })}
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ENERGY_KEYS.map((key) => (
          <li key={key} className="text-small">
            <span className={cn("font-medium", ENERGY_STYLES[key].text)}>
              {ENERGY_STYLES[key].label}
            </span>
            <span className="ml-1 tabular-nums text-ink-muted">
              {breakdown[key] ?? 0}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InsightsContent({ insights }: { insights: WorkspaceInsights }) {
  const thirtyDayTotal = insights.completionsByDay.reduce(
    (sum, d) => sum + d.count,
    0,
  );

  return (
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
          label="Completed"
          value={String(insights.totalCompleted)}
          icon={CheckCircle2Icon}
          highlight
        />
        <StatCard
          label="Open"
          value={String(insights.totalOpen)}
          icon={CircleIcon}
        />
        <StatCard
          label="Streak"
          value={
            insights.streakDays > 0
              ? `${insights.streakDays} day${insights.streakDays === 1 ? "" : "s"}`
              : "—"
          }
          icon={FlameIcon}
        />
        <StatCard
          label="Focus time"
          value={formatFocusMinutes(insights.focusMinutes)}
          icon={TimerIcon}
        />
      </motion.div>

      <motion.section variants={fadeInUp} className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-caption font-medium tracking-wide text-ink-muted uppercase">
            Completions (30 days)
          </h2>
          <span className="text-caption tabular-nums text-ink-muted">
            {thirtyDayTotal} total
          </span>
        </div>
        <div className="rounded-xl border border-border bg-surface px-4 py-4">
          <CompletionsChart data={insights.completionsByDay} />
        </div>
      </motion.section>

      <motion.section variants={fadeInUp} className="space-y-3">
        <h2 className="text-caption font-medium tracking-wide text-ink-muted uppercase">
          Energy mix
        </h2>
        <div className="rounded-xl border border-border bg-surface px-4 py-4">
          <EnergyBreakdown breakdown={insights.energyBreakdown} />
        </div>
      </motion.section>

      {insights.completionsByProject.length > 0 ? (
        <motion.section variants={fadeInUp} className="space-y-3">
          <h2 className="text-caption font-medium tracking-wide text-ink-muted uppercase">
            By project
          </h2>
          <ul className="rounded-xl border border-border bg-surface divide-y divide-border">
            {insights.completionsByProject
              .slice()
              .sort((a, b) => b.count - a.count)
              .slice(0, 8)
              .map((row) => (
                <li
                  key={row.projectId ?? "inbox"}
                  className="flex items-center justify-between px-4 py-3 text-small"
                >
                  <span className="text-ink-secondary">
                    {row.projectId ? "Project" : "No project"}
                  </span>
                  <span className="tabular-nums text-ink">{row.count}</span>
                </li>
              ))}
          </ul>
        </motion.section>
      ) : null}
    </motion.div>
  );
}

export function InsightsDashboard() {
  const { activeWorkspaceId } = useWorkspaces();
  const { insights, isLoading, isError } = useInsights(activeWorkspaceId);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-caption font-medium tracking-wide text-accent uppercase">
            Insights
          </p>
          <h1 className="font-display text-h1 text-ink">Your loops</h1>
          <p className="mt-2 max-w-lg text-small text-ink-muted">
            Completions, streaks, focus time, and energy patterns for your
            active workspace.
          </p>
        </div>
        <Button variant="outline" render={<Link href="/rewind" />}>
          <RewindIcon className="size-4" strokeWidth={1.5} />
          Cloop Rewind
        </Button>
      </header>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-48 rounded-xl" />
        </div>
      ) : isError || !insights ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <BarChart3Icon
            className="mx-auto mb-4 size-10 text-ink-muted"
            strokeWidth={1.5}
          />
          <h2 className="font-display text-h2 text-ink">Couldn&apos;t load insights</h2>
          <p className="mx-auto mt-2 max-w-sm text-small text-ink-muted">
            Check your connection and try again.
          </p>
        </div>
      ) : insights.totalCompleted === 0 && insights.totalOpen === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface/50 px-6 py-16 text-center">
          <ZapIcon
            className="mx-auto mb-4 size-10 text-ink-muted"
            strokeWidth={1.5}
          />
          <h2 className="font-display text-h2 text-ink">No data yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-small text-ink-muted">
            Complete a few tasks to see streaks, charts, and your monthly
            Rewind.
          </p>
          <Button className="mt-6" render={<Link href="/rewind" />}>
            Preview Rewind
          </Button>
        </div>
      ) : (
        <InsightsContent insights={insights} />
      )}
    </div>
  );
}
