import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, labels, taskLabels, tasks, workspaces, type Label } from "@/lib/db";
import type { CreateLabelInput, UpdateLabelInput } from "@/lib/validations/label";
import { ForbiddenError, NotFoundError } from "./errors";
import { requireWorkspaceAccess } from "./context";

const DEFAULT_LABEL_COLOR = "teal";

export async function listLabels(
  userId: string,
  workspaceId: string,
): Promise<Label[]> {
  await requireWorkspaceAccess(userId, workspaceId);

  return db
    .select()
    .from(labels)
    .where(eq(labels.workspaceId, workspaceId))
    .orderBy(asc(labels.name));
}

export async function createLabel(
  userId: string,
  input: CreateLabelInput,
): Promise<Label> {
  await requireWorkspaceAccess(userId, input.workspaceId);

  const [label] = await db
    .insert(labels)
    .values({
      workspaceId: input.workspaceId,
      name: input.name,
      color: input.color ?? DEFAULT_LABEL_COLOR,
    })
    .returning();

  return label;
}

export async function getLabelsForTasks(
  taskIds: string[],
): Promise<Map<string, Label[]>> {
  const map = new Map<string, Label[]>();
  if (taskIds.length === 0) return map;

  const rows = await db
    .select({
      taskId: taskLabels.taskId,
      label: labels,
    })
    .from(taskLabels)
    .innerJoin(labels, eq(taskLabels.labelId, labels.id))
    .where(inArray(taskLabels.taskId, taskIds));

  for (const row of rows) {
    const existing = map.get(row.taskId) ?? [];
    existing.push(row.label);
    map.set(row.taskId, existing);
  }

  return map;
}

export async function setTaskLabels(
  userId: string,
  taskId: string,
  labelIds: string[],
): Promise<Label[]> {
  const { requireTaskAccess } = await import("./tasks");
  const task = await requireTaskAccess(userId, taskId);

  if (labelIds.length > 0) {
    const owned = await db
      .select({ id: labels.id })
      .from(labels)
      .innerJoin(workspaces, eq(labels.workspaceId, workspaces.id))
      .where(
        and(
          eq(workspaces.ownerId, userId),
          eq(labels.workspaceId, task.workspaceId),
          inArray(labels.id, labelIds),
        ),
      );

    if (owned.length !== labelIds.length) {
      throw new ForbiddenError("One or more labels are not accessible");
    }
  }

  await db.transaction(async (tx) => {
    await tx.delete(taskLabels).where(eq(taskLabels.taskId, taskId));
    if (labelIds.length > 0) {
      await tx.insert(taskLabels).values(
        labelIds.map((labelId) => ({
          taskId,
          labelId,
        })),
      );
    }
  });

  const labelMap = await getLabelsForTasks([taskId]);
  return labelMap.get(taskId) ?? [];
}

export async function requireLabelAccess(
  userId: string,
  labelId: string,
): Promise<Label> {
  const [row] = await db
    .select({ label: labels })
    .from(labels)
    .innerJoin(workspaces, eq(labels.workspaceId, workspaces.id))
    .where(and(eq(labels.id, labelId), eq(workspaces.ownerId, userId)))
    .limit(1);

  if (!row) {
    throw new ForbiddenError("Label not accessible");
  }

  return row.label;
}

export async function findOrCreateLabelByName(
  userId: string,
  workspaceId: string,
  name: string,
): Promise<Label> {
  await requireWorkspaceAccess(userId, workspaceId);

  const [existing] = await db
    .select()
    .from(labels)
    .where(
      and(eq(labels.workspaceId, workspaceId), eq(labels.name, name.trim())),
    )
    .limit(1);

  if (existing) return existing;

  return createLabel(userId, { workspaceId, name: name.trim() });
}

export async function updateLabel(
  userId: string,
  labelId: string,
  input: UpdateLabelInput,
): Promise<Label> {
  await requireLabelAccess(userId, labelId);

  const updates: Partial<typeof labels.$inferInsert> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.color !== undefined) updates.color = input.color;

  const [label] = await db
    .update(labels)
    .set(updates)
    .where(eq(labels.id, labelId))
    .returning();

  if (!label) {
    throw new NotFoundError("Label not found");
  }

  return label;
}

export async function deleteLabel(
  userId: string,
  labelId: string,
): Promise<void> {
  await requireLabelAccess(userId, labelId);
  await db.delete(labels).where(eq(labels.id, labelId));
}

export async function getLabelTaskCounts(
  userId: string,
  workspaceId: string,
): Promise<Map<string, number>> {
  await requireWorkspaceAccess(userId, workspaceId);

  const rows = await db
    .select({
      labelId: taskLabels.labelId,
      count: sql<number>`count(*)::int`,
    })
    .from(taskLabels)
    .innerJoin(labels, eq(taskLabels.labelId, labels.id))
    .innerJoin(tasks, eq(taskLabels.taskId, tasks.id))
    .where(
      and(
        eq(labels.workspaceId, workspaceId),
        eq(tasks.isCompleted, false),
        isNull(tasks.parentTaskId),
      ),
    )
    .groupBy(taskLabels.labelId);

  return new Map(rows.map((row) => [row.labelId, row.count]));
}
