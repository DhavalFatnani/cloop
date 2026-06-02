export type FocusPhase = "setup" | "active" | "summary";

export type FocusEntryMode = "session" | "single";

export type PlannedTaskStatus = "pending" | "completed" | "skipped";

export type PlannedTask = {
  id: string;
  title: string;
  status: PlannedTaskStatus;
};

export type FocusSessionRecord = {
  id: string;
  startedAt: number;
  endedAt: number;
  entryMode: FocusEntryMode;
  plannedCount: number;
  completedCount: number;
  skippedCount: number;
  completionRate: number;
  focusDurationMs: number;
  taskTitles: {
    id: string;
    title: string;
    status: PlannedTaskStatus;
  }[];
};

export type FocusLifetimeStats = {
  totalSessions: number;
  totalTasksPlanned: number;
  totalTasksCompleted: number;
  totalFocusMinutes: number;
  averageCompletionRate: number;
  recentSessions: FocusSessionRecord[];
};
