import type {
  FocusEntryMode,
  FocusLifetimeStats,
  FocusSessionRecord,
  PlannedTask,
} from "@/lib/focus/types";

const STORAGE_KEY = "cloop:focus-sessions";
const MAX_SESSIONS = 100;

function readSessions(): FocusSessionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FocusSessionRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSessions(sessions: FocusSessionRecord[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(sessions.slice(0, MAX_SESSIONS)),
    );
  } catch {
    // ignore
  }
}

export function buildSessionRecord(input: {
  id: string;
  startedAt: number;
  endedAt: number;
  entryMode: FocusEntryMode;
  plannedTasks: PlannedTask[];
}): FocusSessionRecord {
  const completedCount = input.plannedTasks.filter(
    (task) => task.status === "completed",
  ).length;
  const skippedCount = input.plannedTasks.filter(
    (task) => task.status === "skipped",
  ).length;
  const plannedCount = input.plannedTasks.length;
  const completionRate =
    plannedCount > 0 ? Math.round((completedCount / plannedCount) * 100) : 0;

  return {
    id: input.id,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    entryMode: input.entryMode,
    plannedCount,
    completedCount,
    skippedCount,
    completionRate,
    focusDurationMs: Math.max(0, input.endedAt - input.startedAt),
    taskTitles: input.plannedTasks.map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
    })),
  };
}

export function saveFocusSession(record: FocusSessionRecord) {
  const sessions = readSessions().filter((session) => session.id !== record.id);
  writeSessions([record, ...sessions]);
}

export function getFocusSessionHistory(): FocusSessionRecord[] {
  return readSessions().sort((a, b) => b.startedAt - a.startedAt);
}

export function getFocusLifetimeStats(): FocusLifetimeStats {
  const recentSessions = getFocusSessionHistory();
  const totalSessions = recentSessions.length;
  const totalTasksPlanned = recentSessions.reduce(
    (sum, session) => sum + session.plannedCount,
    0,
  );
  const totalTasksCompleted = recentSessions.reduce(
    (sum, session) => sum + session.completedCount,
    0,
  );
  const totalFocusMinutes = Math.round(
    recentSessions.reduce((sum, session) => sum + session.focusDurationMs, 0) /
      60_000,
  );
  const averageCompletionRate =
    totalSessions > 0
      ? Math.round(
          recentSessions.reduce(
            (sum, session) => sum + session.completionRate,
            0,
          ) / totalSessions,
        )
      : 0;

  return {
    totalSessions,
    totalTasksPlanned,
    totalTasksCompleted,
    totalFocusMinutes,
    averageCompletionRate,
    recentSessions: recentSessions.slice(0, 7),
  };
}

export function formatFocusDuration(ms: number) {
  const totalMinutes = Math.max(1, Math.round(ms / 60_000));
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
}
