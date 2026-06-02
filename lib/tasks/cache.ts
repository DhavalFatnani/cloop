import type { QueryClient } from "@tanstack/react-query";
import type { TaskWithLabels } from "@/lib/task-types";
import type { ReorderTasksInput } from "@/lib/validations/task";

export function patchTaskInList(
  tasks: TaskWithLabels[] | undefined,
  task: TaskWithLabels,
) {
  if (!tasks) return tasks;
  return tasks.map((item) => (item.id === task.id ? task : item));
}

export function removeTaskFromList(
  tasks: TaskWithLabels[] | undefined,
  taskId: string,
) {
  if (!tasks) return tasks;
  return tasks.filter((item) => item.id !== taskId);
}

export function appendTaskToList(
  tasks: TaskWithLabels[] | undefined,
  task: TaskWithLabels,
) {
  if (!tasks) return [task];
  if (tasks.some((item) => item.id === task.id)) return tasks;
  return [...tasks, task];
}

/** Apply optimistic complete toggle to a task list. */
export function applyCompleteToTaskList(
  tasks: TaskWithLabels[] | undefined,
  taskId: string,
  isCompleted: boolean,
  includeCompleted: boolean,
): TaskWithLabels[] | undefined {
  if (!tasks) return tasks;

  if (isCompleted && !includeCompleted) {
    return tasks.filter((item) => item.id !== taskId);
  }

  return tasks.map((item) =>
    item.id === taskId
      ? {
          ...item,
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
        }
      : item,
  );
}

/** Apply reorder payload and return tasks in display order. */
export function applyReorderToTaskList(
  tasks: TaskWithLabels[],
  items: ReorderTasksInput["items"],
): TaskWithLabels[] {
  const itemById = new Map(items.map((item) => [item.id, item]));
  const orderedIds = [...items]
    .sort((a, b) => a.position - b.position)
    .map((item) => item.id);

  const byId = new Map(tasks.map((task) => [task.id, task]));
  const ordered: TaskWithLabels[] = [];

  for (const id of orderedIds) {
    const task = byId.get(id);
    const item = itemById.get(id);
    if (!task || !item) continue;
    ordered.push({
      ...task,
      position: item.position,
      sectionId:
        item.sectionId !== undefined ? item.sectionId : task.sectionId,
    });
    byId.delete(id);
  }

  for (const task of tasks) {
    if (byId.has(task.id)) {
      ordered.push(task);
    }
  }

  return ordered;
}

export function applyCreatedTaskToCache(
  queryClient: QueryClient,
  task: TaskWithLabels,
  inboxTasksQueryKey: (
    workspaceId: string | null,
    includeCompleted: boolean,
  ) => readonly unknown[],
  projectTasksQueryKey: (
    projectId: string | null,
    includeCompleted: boolean,
  ) => readonly unknown[],
  taskQueryKey: (taskId: string | null) => readonly unknown[],
) {
  const append = (current: TaskWithLabels[] | undefined) =>
    appendTaskToList(current, task);

  if (!task.projectId) {
    queryClient.setQueryData(
      inboxTasksQueryKey(task.workspaceId, false),
      append,
    );
    queryClient.setQueryData(
      inboxTasksQueryKey(task.workspaceId, true),
      append,
    );
  } else {
    queryClient.setQueryData(
      projectTasksQueryKey(task.projectId, false),
      append,
    );
    queryClient.setQueryData(
      projectTasksQueryKey(task.projectId, true),
      append,
    );
  }

  queryClient.setQueryData(taskQueryKey(task.id), task);
}

export function invalidateAllTaskQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["tasks"] });
}
