"use client";

import Link from "next/link";
import { SparklesIcon } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { useInsights } from "@/hooks/use-insights";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { fadeInUp } from "@/lib/motion";

export function WhatNowCard() {
  const { activeWorkspaceId } = useWorkspaces();
  const { insights, isLoading } = useInsights(activeWorkspaceId);

  if (isLoading || !insights) return null;

  const suggestion =
    insights.totalOpen === 0
      ? "You're clear — capture something new or review insights."
      : insights.streakDays >= 3
        ? `You're on a ${insights.streakDays}-day streak. Tackle one high-priority task to keep it going.`
        : insights.focusMinutes > 0
          ? `You've logged ~${insights.focusMinutes} focus minutes recently. Pick one task and start a focus session.`
          : `${insights.totalOpen} open loops — start with the smallest task and close one loop.`;

  return (
    <motion.section
      {...fadeInUp}
      className="mb-6 rounded-xl border border-border bg-surface/80 p-4"
    >
      <div className="flex items-start gap-3">
        <SparklesIcon className="mt-0.5 size-5 text-accent" strokeWidth={1.5} />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-h3 text-ink">What should I do now?</h2>
          <p className="mt-1 text-small text-ink-muted">{suggestion}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" render={<Link href="/focus" />}>
              Start focus
            </Button>
            <Button size="sm" variant="outline" render={<Link href="/insights" />}>
              View insights
            </Button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
