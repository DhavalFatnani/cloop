import type { Label } from "@/lib/db";
import type { TaskWithLabels } from "@/lib/task-types";
import type { CreateTaskInput } from "@/lib/validations/task";

export function buildOptimisticTask(
  input: CreateTaskInput,
  options?: { labels?: Label[]; position?: number; id?: string },
): TaskWithLabels {
  return {
    id: options?.id ?? `optimistic-${crypto.randomUUID()}`,
    workspaceId: input.workspaceId,
    projectId: input.projectId ?? null,
    sectionId: input.sectionId ?? null,
    parentTaskId: input.parentTaskId ?? null,
    title: input.title,
    description: input.description ?? null,
    dueDate: input.dueDate ? new Date(input.dueDate) : null,
    dueHasTime: input.dueHasTime ?? false,
    deadline: input.deadline ?? null,
    priority: input.priority ?? 4,
    estimatedMinutes: input.estimatedMinutes ?? null,
    energy: input.energy ?? null,
    recurrenceRule: input.recurrenceRule ?? null,
    isCompleted: false,
    completedAt: null,
    position: options?.position ?? 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    labels: options?.labels ?? [],
    attachmentCount: 0,
  };
}
