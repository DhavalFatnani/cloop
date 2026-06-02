import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  db,
  projects,
  sections,
  taskLabels,
  tasks,
  workspaces,
  type Task,
} from "@/lib/db";
import { getNextDueDate } from "@/lib/scheduling/recurrence";
import type {
  CompleteTaskInput,
  CreateTaskInput,
  ListTasksQuery,
  ReorderTasksInput,
  UpdateTaskInput,
} from "@/lib/validations/task";
import type { SavedFilterQuery } from "@/lib/validations/task-filter";
import { getAttachmentsForTasks } from "./attachments";
import { ForbiddenError, NotFoundError } from "./errors";
import { requireWorkspaceAccess } from "./context";
import { getLabelsForTasks, setTaskLabels } from "./labels";
import { queryTasks } from "./query";
import { getSavedFilter } from "./saved-filters";
import { requireProjectAccess } from "./projects";

import type { TaskWithLabels } from "@/lib/task-types";

export async function requireTaskAccess(
  userId: string,
  taskId: string,
): Promise<Task> {
  const [row] = await db
    .select({ task: tasks })
    .from(tasks)
    .innerJoin(workspaces, eq(tasks.workspaceId, workspaces.id))
    .where(and(eq(tasks.id, taskId), eq(workspaces.ownerId, userId)))
    .limit(1);

  if (!row) {
    throw new ForbiddenError("Task not accessible");
  }

  return row.task;
}

async function attachLabels(items: Task[]): Promise<TaskWithLabels[]> {
  const taskIds = items.map((item) => item.id);
  const labelMap = await getLabelsForTasks(taskIds);
  const attachmentMap = await getAttachmentsForTasks(taskIds);
  return items.map((item) => ({
    ...item,
    labels: labelMap.get(item.id) ?? [],
    attachments: attachmentMap.get(item.id) ?? [],
    attachmentCount: attachmentMap.get(item.id)?.length ?? 0,
  }));
}

function nextPosition(existing: Task[]) {
  if (existing.length === 0) return 0;
  return Math.max(...existing.map((task) => task.position)) + 1;
}

async function validateSectionForProject(
  userId: string,
  sectionId: string | null | undefined,
  projectId: string | null | undefined,
) {
  if (!sectionId) return;

  if (!projectId) {
    throw new ForbiddenError("Section requires a project");
  }

  const [row] = await db
    .select({ section: sections })
    .from(sections)
    .innerJoin(projects, eq(sections.projectId, projects.id))
    .innerJoin(workspaces, eq(projects.workspaceId, workspaces.id))
    .where(
      and(
        eq(sections.id, sectionId),
        eq(projects.id, projectId),
        eq(workspaces.ownerId, userId),
      ),
    )
    .limit(1);

  if (!row) {
    throw new ForbiddenError("Section not accessible for this project");
  }
}

export async function listTasks(
  userId: string,
  query: ListTasksQuery,
): Promise<TaskWithLabels[]> {
  if (query.savedFilterId) {
    const saved = await getSavedFilter(userId, query.savedFilterId);
    if (saved.workspaceId !== query.workspaceId) {
      throw new ForbiddenError("Saved filter must be in the same workspace");
    }
    const savedQuery = saved.query as SavedFilterQuery;
    return queryTasks(userId, {
      workspaceId: query.workspaceId,
      ...savedQuery,
      projectId: query.projectId,
      sectionId: query.sectionId,
      parentTaskId: query.parentTaskId,
      inbox: query.inbox ?? savedQuery.inbox,
      includeCompleted: query.includeCompleted ?? savedQuery.includeCompleted,
      labelIds: query.labelIds ?? savedQuery.labelIds,
      priorities: query.priorities ?? savedQuery.priorities,
      search: query.search ?? savedQuery.search ?? undefined,
      sortBy: query.sortBy ?? savedQuery.sortBy,
      sortOrder: query.sortOrder ?? savedQuery.sortOrder,
      limit: query.limit,
      offset: query.offset,
    });
  }

  return queryTasks(userId, {
    workspaceId: query.workspaceId,
    projectId: query.projectId,
    sectionId: query.sectionId,
    parentTaskId: query.parentTaskId,
    inbox: query.inbox,
    includeCompleted: query.includeCompleted,
    labelIds: query.labelIds,
    priorities: query.priorities,
    energy: query.energy,
    dueAfter: query.dueAfter,
    dueBefore: query.dueBefore,
    deadlineAfter: query.deadlineAfter,
    deadlineBefore: query.deadlineBefore,
    search: query.search,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
    limit: query.limit,
    offset: query.offset,
  });
}

export async function getTask(
  userId: string,
  taskId: string,
): Promise<TaskWithLabels> {
  const task = await requireTaskAccess(userId, taskId);
  const [withLabels] = await attachLabels([task]);
  return withLabels;
}

export async function createTask(
  userId: string,
  input: CreateTaskInput,
): Promise<TaskWithLabels> {
  await requireWorkspaceAccess(userId, input.workspaceId);

  let projectId = input.projectId ?? null;
  let sectionId = input.sectionId ?? null;
  const parentTaskId = input.parentTaskId ?? null;

  if (parentTaskId) {
    const parent = await requireTaskAccess(userId, parentTaskId);
    if (parent.workspaceId !== input.workspaceId) {
      throw new ForbiddenError("Parent task must be in the same workspace");
    }
    projectId = parent.projectId;
    sectionId = parent.sectionId;
  }

  if (projectId) {
    const project = await requireProjectAccess(userId, projectId);
    if (project.workspaceId !== input.workspaceId) {
      throw new ForbiddenError("Project must be in the same workspace");
    }

    if (!sectionId && !parentTaskId) {
      const [firstSection] = await db
        .select({ id: sections.id })
        .from(sections)
        .where(eq(sections.projectId, projectId))
        .orderBy(asc(sections.position), asc(sections.createdAt))
        .limit(1);

      if (firstSection) {
        sectionId = firstSection.id;
      }
    }
  } else {
    sectionId = null;
  }

  await validateSectionForProject(userId, sectionId, projectId);

  const siblings = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.workspaceId, input.workspaceId),
        sectionId
          ? eq(tasks.sectionId, sectionId)
          : projectId
            ? and(eq(tasks.projectId, projectId), isNull(tasks.sectionId))
            : and(isNull(tasks.projectId), isNull(tasks.parentTaskId)),
        parentTaskId
          ? eq(tasks.parentTaskId, parentTaskId)
          : isNull(tasks.parentTaskId),
      ),
    );

  const [task] = await db
    .insert(tasks)
    .values({
      workspaceId: input.workspaceId,
      projectId,
      sectionId,
      parentTaskId,
      title: input.title,
      description: input.description ?? null,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      dueHasTime: input.dueHasTime ?? false,
      deadline: input.deadline ?? null,
      priority: input.priority ?? 4,
      estimatedMinutes: input.estimatedMinutes ?? null,
      energy: input.energy ?? null,
      recurrenceRule: input.recurrenceRule ?? null,
      position: nextPosition(siblings),
    })
    .returning();

  if (input.labelIds && input.labelIds.length > 0) {
    await setTaskLabels(userId, task.id, input.labelIds);
  }

  return getTask(userId, task.id);
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
): Promise<TaskWithLabels> {
  const existing = await requireTaskAccess(userId, taskId);

  const projectId =
    input.projectId !== undefined ? input.projectId : existing.projectId;
  let sectionId =
    input.sectionId !== undefined ? input.sectionId : existing.sectionId;

  if (input.projectId !== undefined && input.projectId) {
    const project = await requireProjectAccess(userId, input.projectId);
    if (project.workspaceId !== existing.workspaceId) {
      throw new ForbiddenError("Project must be in the same workspace");
    }
  }

  if (projectId === null) {
    sectionId = null;
  }

  await validateSectionForProject(userId, sectionId, projectId);

  const updates: Partial<typeof tasks.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updates.title = input.title;
  if (input.description !== undefined) updates.description = input.description;
  if (input.projectId !== undefined) updates.projectId = input.projectId;
  if (input.sectionId !== undefined) updates.sectionId = input.sectionId;
  if (input.dueDate !== undefined) {
    updates.dueDate = input.dueDate ? new Date(input.dueDate) : null;
  }
  if (input.dueHasTime !== undefined) updates.dueHasTime = input.dueHasTime;
  if (input.deadline !== undefined) updates.deadline = input.deadline;
  if (input.priority !== undefined) updates.priority = input.priority;
  if (input.estimatedMinutes !== undefined) {
    updates.estimatedMinutes = input.estimatedMinutes;
  }
  if (input.energy !== undefined) updates.energy = input.energy;
  if (input.recurrenceRule !== undefined) {
    updates.recurrenceRule = input.recurrenceRule;
  }

  if (Object.keys(updates).length > 1) {
    const [task] = await db
      .update(tasks)
      .set(updates)
      .where(eq(tasks.id, taskId))
      .returning();

    if (!task) {
      throw new NotFoundError("Task not found");
    }
  }

  if (input.labelIds !== undefined) {
    await setTaskLabels(userId, taskId, input.labelIds);
  }

  return getTask(userId, taskId);
}

export async function completeTask(
  userId: string,
  taskId: string,
  input: CompleteTaskInput,
): Promise<TaskWithLabels> {
  const existing = await requireTaskAccess(userId, taskId);

  const [task] = await db
    .update(tasks)
    .set({
      isCompleted: input.isCompleted,
      completedAt: input.isCompleted ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, taskId))
    .returning();

  if (!task) {
    throw new NotFoundError("Task not found");
  }

  if (
    input.isCompleted &&
    existing.recurrenceRule &&
    !existing.parentTaskId
  ) {
    const nextDue = getNextDueDate(
      existing.recurrenceRule,
      existing.dueDate,
      existing.dueHasTime,
    );

    if (nextDue) {
      const labelRows = await db
        .select({ labelId: taskLabels.labelId })
        .from(taskLabels)
        .where(eq(taskLabels.taskId, taskId));

      await createTask(userId, {
        workspaceId: existing.workspaceId,
        title: existing.title,
        projectId: existing.projectId,
        sectionId: existing.sectionId,
        description: existing.description,
        dueDate: nextDue.toISOString(),
        dueHasTime: existing.dueHasTime,
        deadline: existing.deadline,
        priority: existing.priority,
        estimatedMinutes: existing.estimatedMinutes,
        energy: existing.energy,
        recurrenceRule: existing.recurrenceRule,
        labelIds: labelRows.map((row) => row.labelId),
      });
    }
  }

  return getTask(userId, taskId);
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  await requireTaskAccess(userId, taskId);
  await db.delete(tasks).where(eq(tasks.id, taskId));
}

export async function reorderTasks(
  userId: string,
  input: ReorderTasksInput,
): Promise<TaskWithLabels[]> {
  await requireWorkspaceAccess(userId, input.workspaceId);

  const ids = input.items.map((item) => item.id);
  const owned = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(
      and(
        eq(tasks.workspaceId, input.workspaceId),
        inArray(tasks.id, ids),
      ),
    );

  if (owned.length !== ids.length) {
    throw new ForbiddenError("One or more tasks are not accessible");
  }

  // Batch all rows into a single UPDATE ... CASE statement instead of one
  // round-trip per item (serverless Postgres makes per-row awaits expensive).
  const positionCase = sql`(case ${sql.join(
    input.items.map(
      (item) => sql`when ${tasks.id} = ${item.id} then ${item.position}`,
    ),
    sql` `,
  )} else ${tasks.position} end)`;

  const sectionItems = input.items.filter((item) => item.sectionId !== undefined);
  const update: Record<string, unknown> = {
    position: positionCase,
    updatedAt: new Date(),
  };
  if (sectionItems.length > 0) {
    update.sectionId = sql`(case ${sql.join(
      sectionItems.map(
        (item) =>
          sql`when ${tasks.id} = ${item.id} then ${item.sectionId}::uuid`,
      ),
      sql` `,
    )} else ${tasks.sectionId} end)`;
  }

  await db
    .update(tasks)
    .set(update)
    .where(and(eq(tasks.workspaceId, input.workspaceId), inArray(tasks.id, ids)));

  const projectId = input.items.length
    ? (
        await requireTaskAccess(userId, input.items[0].id)
      ).projectId
    : null;

  if (projectId) {
    return listTasks(userId, {
      workspaceId: input.workspaceId,
      projectId,
      includeCompleted: true,
    });
  }

  return listTasks(userId, {
    workspaceId: input.workspaceId,
    inbox: true,
    includeCompleted: true,
  });
}
