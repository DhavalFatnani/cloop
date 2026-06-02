import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  or,
} from "drizzle-orm";
import { db, taskLabels, tasks, type Task } from "@/lib/db";
import type { TaskWithLabels } from "@/lib/task-types";
import type { TaskFilterInput } from "@/lib/validations/task-filter";
import { getAttachmentCountsForTasks } from "./attachments";
import { requireWorkspaceAccess } from "./context";
import { getLabelsForTasks } from "./labels";
import { resolveTaskLimit, resolveTaskOffset } from "./pagination";

export { MAX_TASK_LIMIT, resolveTaskLimit, resolveTaskOffset } from "./pagination";

const SORT_COLUMNS = {
  position: tasks.position,
  dueDate: tasks.dueDate,
  priority: tasks.priority,
  createdAt: tasks.createdAt,
} as const;

async function attachLabels(items: Task[]): Promise<TaskWithLabels[]> {
  const taskIds = items.map((item) => item.id);
  const labelMap = await getLabelsForTasks(taskIds);
  const countMap = await getAttachmentCountsForTasks(taskIds);
  return items.map((item) => ({
    ...item,
    labels: labelMap.get(item.id) ?? [],
    attachmentCount: countMap.get(item.id) ?? 0,
  }));
}

export async function queryTasks(
  userId: string,
  filter: TaskFilterInput,
): Promise<TaskWithLabels[]> {
  await requireWorkspaceAccess(userId, filter.workspaceId);

  const filters = [eq(tasks.workspaceId, filter.workspaceId)];

  if (!filter.includeCompleted) {
    filters.push(eq(tasks.isCompleted, false));
  }

  if (filter.inbox) {
    filters.push(isNull(tasks.projectId), isNull(tasks.parentTaskId));
  } else if (filter.parentTaskId) {
    filters.push(eq(tasks.parentTaskId, filter.parentTaskId));
  } else if (filter.projectId) {
    filters.push(eq(tasks.projectId, filter.projectId), isNull(tasks.parentTaskId));
  } else if (!filter.parentTaskId) {
    filters.push(isNull(tasks.parentTaskId));
  }

  if (filter.sectionId) {
    filters.push(eq(tasks.sectionId, filter.sectionId));
  }

  const projectIds = [
    ...(filter.projectIds ?? []),
    ...(filter.projectId ? [filter.projectId] : []),
  ];
  if (projectIds.length > 0) {
    filters.push(inArray(tasks.projectId, [...new Set(projectIds)]));
  }

  if (filter.priorities?.length) {
    filters.push(inArray(tasks.priority, filter.priorities));
  }

  if (filter.energy) {
    filters.push(eq(tasks.energy, filter.energy));
  }

  if (filter.dueAfter) {
    filters.push(gte(tasks.dueDate, new Date(filter.dueAfter)));
  }
  if (filter.dueBefore) {
    filters.push(lte(tasks.dueDate, new Date(filter.dueBefore)));
  }
  if (filter.deadlineAfter) {
    filters.push(gte(tasks.deadline, filter.deadlineAfter));
  }
  if (filter.deadlineBefore) {
    filters.push(lte(tasks.deadline, filter.deadlineBefore));
  }

  if (filter.search?.trim()) {
    const term = `%${filter.search.trim()}%`;
    filters.push(
      or(ilike(tasks.title, term), ilike(tasks.description, term))!,
    );
  }

  if (filter.labelIds?.length) {
    const labeled = await db
      .selectDistinct({ taskId: taskLabels.taskId })
      .from(taskLabels)
      .where(inArray(taskLabels.labelId, filter.labelIds));

    const taskIds = labeled.map((row) => row.taskId);
    if (taskIds.length === 0) {
      return [];
    }
    filters.push(inArray(tasks.id, taskIds));
  }

  const sortBy = filter.sortBy ?? "position";
  const sortOrder = filter.sortOrder ?? "asc";
  const direction = sortOrder === "desc" ? desc : asc;

  // Sort in SQL so LIMIT/OFFSET return the correct page. Postgres orders NULLs
  // last for ASC and first for DESC, matching the previous "missing = largest"
  // behaviour. createdAt asc is the stable tiebreaker.
  const rows = await db
    .select()
    .from(tasks)
    .where(and(...filters))
    .orderBy(direction(SORT_COLUMNS[sortBy]), asc(tasks.createdAt))
    .limit(resolveTaskLimit(filter.limit))
    .offset(resolveTaskOffset(filter.offset));

  return attachLabels(rows);
}

export async function searchTasks(
  userId: string,
  workspaceId: string,
  search: string,
  limit = 50,
): Promise<TaskWithLabels[]> {
  return queryTasks(userId, {
    workspaceId,
    search,
    includeCompleted: false,
    sortBy: "createdAt",
    sortOrder: "desc",
    limit,
  });
}
