export type MilestoneKind =
  | "first-completion"
  | "today-cleared"
  | "inbox-zero"
  | "project-complete"
  | "streak";

export type MilestoneEvent = {
  kind: MilestoneKind;
  title: string;
  subtitle?: string;
  /** Unique key for dedupe within a day */
  dedupeKey: string;
  /** Higher wins when multiple milestones fire at once */
  priority: number;
  meta?: {
    projectName?: string;
    streakDays?: number;
  };
};

export const MILESTONE_PRIORITY: Record<MilestoneKind, number> = {
  "first-completion": 100,
  "project-complete": 90,
  "inbox-zero": 80,
  "today-cleared": 70,
  streak: 60,
};

export const STREAK_MILESTONES = [3, 7, 14, 30] as const;
