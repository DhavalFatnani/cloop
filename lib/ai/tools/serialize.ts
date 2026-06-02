import type { TaskWithLabels } from "@/lib/task-types";
import {
  findOrCreateLabelByName,
  listLabels,
} from "@/lib/tasks/labels";

export function serializeTask(task: TaskWithLabels) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    isCompleted: task.isCompleted,
    dueDate: task.dueDate?.toISOString() ?? null,
    dueHasTime: task.dueHasTime,
    deadline: task.deadline,
    priority: task.priority,
    estimatedMinutes: task.estimatedMinutes,
    energy: task.energy,
    projectId: task.projectId,
    sectionId: task.sectionId,
    parentTaskId: task.parentTaskId,
    labels: task.labels.map((label) => label.name),
    recurrenceRule: task.recurrenceRule,
  };
}

export function serializeTasks(tasks: TaskWithLabels[]) {
  return tasks.map(serializeTask);
}

export async function resolveLabelIds(
  userId: string,
  workspaceId: string,
  labelNames: string[] | undefined,
): Promise<string[]> {
  if (!labelNames?.length) return [];
  const ids: string[] = [];
  for (const name of labelNames) {
    const label = await findOrCreateLabelByName(userId, workspaceId, name);
    ids.push(label.id);
  }
  return ids;
}

export async function resolveLabelIdsByNames(
  userId: string,
  workspaceId: string,
  names: string[],
): Promise<string[]> {
  const labels = await listLabels(userId, workspaceId);
  const byName = new Map(labels.map((label) => [label.name.toLowerCase(), label.id]));
  const ids: string[] = [];
  for (const name of names) {
    const id = byName.get(name.toLowerCase());
    if (id) ids.push(id);
  }
  return ids;
}
