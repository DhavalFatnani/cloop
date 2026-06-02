import { and, asc, eq, gte, isNotNull, isNull, lt } from "drizzle-orm";
import { db, tasks } from "@/lib/db";
import {
  addCalendarDays,
  calendarDateKey,
  formatDayHeading,
} from "@/lib/scheduling/dates";
import type { TaskWithLabels } from "@/lib/task-types";
import type {
  RescheduleTaskInput,
  ScheduledTasksQuery,
  TodayTasksResult,
  UpcomingTasksResult,
} from "@/lib/validations/scheduling";
import { dueDateForDay } from "@/lib/scheduling/dates";
import { getAttachmentCountsForTasks } from "./attachments";
import { requireWorkspaceAccess } from "./context";
import { ForbiddenError, NotFoundError } from "./errors";
import { getLabelsForTasks } from "./labels";
import { getTask, requireTaskAccess } from "./tasks";

async function attachLabels(items: typeof tasks.$inferSelect[]) {
  const taskIds = items.map((item) => item.id);
  const labelMap = await getLabelsForTasks(taskIds);
  const countMap = await getAttachmentCountsForTasks(taskIds);
  return items.map((item) => ({
    ...item,
    labels: labelMap.get(item.id) ?? [],
    attachmentCount: countMap.get(item.id) ?? 0,
  }));
}

async function listScheduledCandidates(
  userId: string,
  workspaceId: string,
): Promise<TaskWithLabels[]> {
  await requireWorkspaceAccess(userId, workspaceId);

  const rows = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.workspaceId, workspaceId),
        eq(tasks.isCompleted, false),
        isNull(tasks.parentTaskId),
        isNotNull(tasks.dueDate),
      ),
    )
    .orderBy(asc(tasks.dueDate), asc(tasks.position));

  return attachLabels(rows);
}

function resolveAsOf(query: ScheduledTasksQuery): string {
  return query.asOf ?? calendarDateKey(new Date(), query.tzOffset);
}

export async function listTodayTasks(
  userId: string,
  query: ScheduledTasksQuery,
): Promise<TodayTasksResult> {
  const asOf = resolveAsOf(query);
  const candidates = await listScheduledCandidates(userId, query.workspaceId);

  const overdue: TaskWithLabels[] = [];
  const today: TaskWithLabels[] = [];

  for (const task of candidates) {
    if (!task.dueDate) continue;
    const key = calendarDateKey(task.dueDate, query.tzOffset);
    if (key < asOf) {
      overdue.push(task);
    } else if (key === asOf) {
      today.push(task);
    }
  }

  return { overdue, today, completedTodayCount: await countCompletedToday(userId, query, asOf) };
}

async function countCompletedToday(
  userId: string,
  query: ScheduledTasksQuery,
  asOf: string,
): Promise<number> {
  await requireWorkspaceAccess(userId, query.workspaceId);

  const dayStart = dueDateForDay(asOf, null, false, query.tzOffset);
  const dayEnd = dueDateForDay(
    addCalendarDays(asOf, 1),
    null,
    false,
    query.tzOffset,
  );

  const rows = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(
      and(
        eq(tasks.workspaceId, query.workspaceId),
        eq(tasks.isCompleted, true),
        isNull(tasks.parentTaskId),
        isNotNull(tasks.completedAt),
        gte(tasks.completedAt, new Date(dayStart)),
        lt(tasks.completedAt, new Date(dayEnd)),
      ),
    );

  return rows.length;
}

export async function listUpcomingTasks(
  userId: string,
  query: ScheduledTasksQuery,
): Promise<UpcomingTasksResult> {
  const asOf = resolveAsOf(query);
  const candidates = await listScheduledCandidates(userId, query.workspaceId);

  const dayKeys = Array.from({ length: 7 }, (_, index) =>
    addCalendarDays(asOf, index + 1),
  );

  const buckets = new Map<string, TaskWithLabels[]>(
    dayKeys.map((dateKey) => [dateKey, []]),
  );

  for (const task of candidates) {
    if (!task.dueDate) continue;
    const key = calendarDateKey(task.dueDate, query.tzOffset);
    const bucket = buckets.get(key);
    if (bucket) bucket.push(task);
  }

  return {
    days: dayKeys.map((dateKey) => ({
      dateKey,
      label: formatDayHeading(dateKey, query.tzOffset, asOf),
      tasks: buckets.get(dateKey) ?? [],
    })),
  };
}

export async function rescheduleTask(
  userId: string,
  input: RescheduleTaskInput,
): Promise<TaskWithLabels> {
  await requireWorkspaceAccess(userId, input.workspaceId);
  const existing = await requireTaskAccess(userId, input.taskId);

  if (existing.workspaceId !== input.workspaceId) {
    throw new ForbiddenError("Task must be in the same workspace");
  }

  const dueDate = dueDateForDay(
    input.dateKey,
    existing.dueDate,
    existing.dueHasTime,
    input.tzOffset,
  );

  const [task] = await db
    .update(tasks)
    .set({
      dueDate: new Date(dueDate),
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, input.taskId))
    .returning();

  if (!task) {
    throw new NotFoundError("Task not found");
  }

  return getTask(userId, task.id);
}
