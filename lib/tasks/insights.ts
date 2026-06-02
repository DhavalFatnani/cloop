import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { requireWorkspaceAccess } from "@/lib/tasks/context";
import { eq } from "drizzle-orm";

export type WorkspaceInsights = {
  completionsByDay: Array<{ date: string; count: number }>;
  completionsByProject: Array<{ projectId: string | null; count: number }>;
  focusMinutes: number;
  streakDays: number;
  energyBreakdown: Record<string, number>;
  totalOpen: number;
  totalCompleted: number;
};

export async function insightsForUser(
  userId: string,
  workspaceId: string,
): Promise<WorkspaceInsights> {
  await requireWorkspaceAccess(userId, workspaceId);
  return getWorkspaceInsights(workspaceId);
}

async function getWorkspaceInsights(
  workspaceId: string,
): Promise<WorkspaceInsights> {
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const rows = await db
    .select({
      id: tasks.id,
      projectId: tasks.projectId,
      energy: tasks.energy,
      isCompleted: tasks.isCompleted,
      completedAt: tasks.completedAt,
      estimatedMinutes: tasks.estimatedMinutes,
    })
    .from(tasks)
    .where(eq(tasks.workspaceId, workspaceId));

  const completionsByDay = new Map<string, number>();
  const completionsByProject = new Map<string | null, number>();
  const energyBreakdown: Record<string, number> = {
    low: 0,
    medium: 0,
    high: 0,
    unset: 0,
  };

  let totalOpen = 0;
  let totalCompleted = 0;
  let focusMinutes = 0;
  const completionDays = new Set<string>();

  for (const row of rows) {
    if (row.isCompleted) {
      totalCompleted += 1;
      if (row.completedAt) {
        const completedAt = row.completedAt;
        if (completedAt >= since) {
          const key = completedAt.toISOString().slice(0, 10);
          completionsByDay.set(key, (completionsByDay.get(key) ?? 0) + 1);
        }
        completionDays.add(completedAt.toISOString().slice(0, 10));
      }
      if (row.estimatedMinutes) focusMinutes += row.estimatedMinutes;
      const pid = row.projectId ?? null;
      completionsByProject.set(pid, (completionsByProject.get(pid) ?? 0) + 1);
    } else {
      totalOpen += 1;
    }

    if (row.energy === "low") energyBreakdown.low += 1;
    else if (row.energy === "medium") energyBreakdown.medium += 1;
    else if (row.energy === "high") energyBreakdown.high += 1;
    else energyBreakdown.unset += 1;
  }

  // Streak: consecutive days with completions ending today
  let streakDays = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if (completionDays.has(key)) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return {
    completionsByDay: [...completionsByDay.entries()]
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    completionsByProject: [...completionsByProject.entries()].map(
      ([projectId, count]) => ({ projectId, count }),
    ),
    focusMinutes,
    streakDays,
    energyBreakdown,
    totalOpen,
    totalCompleted,
  };
}
