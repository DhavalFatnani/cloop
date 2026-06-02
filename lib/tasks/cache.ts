import type { QueryClient } from "@tanstack/react-query";
import type { TaskQueryOptions } from "@/hooks/use-task-query";
import {
  inboxTasksQueryKey,
  projectTasksQueryKey,
  subtasksQueryKey,
  taskQueryKey,
} from "@/lib/tasks/query-keys";
import type { TaskWithLabels } from "@/lib/task-types";
import type { ReorderTasksInput } from "@/lib/validations/task";

type FilterQueryBase = {
  workspaceId?: string | null;
  inbox?: boolean;
  projectId?: string;
  sectionId?: string;
  parentTaskId?: string;
  savedFilterId?: string;
  includeCompleted?: boolean;
};

function taskMatchesFilteredQuery(
  task: TaskWithLabels,
  base: FilterQueryBase,
  options?: TaskQueryOptions,
): boolean {
  if (base.workspaceId != null && task.workspaceId !== base.workspaceId) {
    return false;
  }
  if (base.inbox && task.projectId != null) return false;
  if (base.projectId && task.projectId !== base.projectId) return false;
  if (base.sectionId && task.sectionId !== base.sectionId) return false;
  if (base.parentTaskId && task.parentTaskId !== base.parentTaskId) return false;
  // Saved-filter membership can't be evaluated client-side without filter rules.
  if (base.savedFilterId) return false;
  if (!base.includeCompleted && task.isCompleted) return false;
  if (
    options?.priorities?.length &&
    !options.priorities.includes(task.priority)
  ) {
    return false;
  }
  return true;
}

function forEachFilteredTaskQuery(
  queryClient: QueryClient,
  update: (
    queryKey: readonly unknown[],
    current: TaskWithLabels[],
    base: FilterQueryBase,
    options: TaskQueryOptions,
  ) => TaskWithLabels[],
) {
  for (const query of queryClient
    .getQueryCache()
    .findAll({ queryKey: ["tasks", "filtered"] })) {
    const current = query.state.data as TaskWithLabels[] | undefined;
    if (!current) continue;
    const base = query.queryKey[2] as FilterQueryBase;
    const options = (query.queryKey[3] as TaskQueryOptions | undefined) ?? {};
    queryClient.setQueryData(
      query.queryKey,
      update(query.queryKey, current, base, options),
    );
  }
}

function patchFilteredTaskLists(
  queryClient: QueryClient,
  updater: (current: TaskWithLabels[]) => TaskWithLabels[],
) {
  forEachFilteredTaskQuery(queryClient, (_queryKey, current) =>
    updater(current),
  );
}

function patchFilteredForTask(
  queryClient: QueryClient,
  task: TaskWithLabels,
  updater: (current: TaskWithLabels[], matches: boolean) => TaskWithLabels[],
) {
  forEachFilteredTaskQuery(queryClient, (_queryKey, current, base, options) => {
    const matches = taskMatchesFilteredQuery(task, base, options);
    return updater(current, matches);
  });
}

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

export function replaceOptimisticTaskInList(
  tasks: TaskWithLabels[] | undefined,
  optimisticId: string | undefined,
  task: TaskWithLabels,
) {
  if (!tasks) return [task];
  if (!optimisticId) return appendTaskToList(tasks, task);
  if (!tasks.some((item) => item.id === optimisticId)) {
    return appendTaskToList(tasks, task);
  }
  return tasks.map((item) => (item.id === optimisticId ? task : item));
}

/** Push a newly created task into every mounted task list cache (inbox, project, filtered, subtasks). */
export function appendTaskToAllListCaches(
  queryClient: QueryClient,
  task: TaskWithLabels,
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
  }

  if (task.projectId) {
    queryClient.setQueryData(
      projectTasksQueryKey(task.projectId, false),
      append,
    );
    queryClient.setQueryData(
      projectTasksQueryKey(task.projectId, true),
      append,
    );
  }

  if (task.parentTaskId) {
    queryClient.setQueryData(subtasksQueryKey(task.parentTaskId), append);
  }

  patchFilteredForTask(queryClient, task, (current, matches) =>
    matches ? appendTaskToList(current, task) : current,
  );

  queryClient.setQueryData(taskQueryKey(task.id), task);
}

/** Replace a temp offline id with the server task across all list caches. */
export function replaceOptimisticTaskInAllListCaches(
  queryClient: QueryClient,
  optimisticId: string | undefined,
  task: TaskWithLabels,
) {
  const replace = (current: TaskWithLabels[] | undefined) =>
    replaceOptimisticTaskInList(current, optimisticId, task);

  queryClient.setQueryData(
    inboxTasksQueryKey(task.workspaceId, false),
    replace,
  );
  queryClient.setQueryData(
    inboxTasksQueryKey(task.workspaceId, true),
    replace,
  );

  if (task.projectId) {
    queryClient.setQueryData(
      projectTasksQueryKey(task.projectId, false),
      replace,
    );
    queryClient.setQueryData(
      projectTasksQueryKey(task.projectId, true),
      replace,
    );
  }

  if (task.parentTaskId) {
    queryClient.setQueryData(subtasksQueryKey(task.parentTaskId), replace);
  }

  if (optimisticId) {
    queryClient.removeQueries({ queryKey: taskQueryKey(optimisticId) });
  }

  patchFilteredTaskLists(queryClient, (current) =>
    replaceOptimisticTaskInList(current, optimisticId, task),
  );

  queryClient.setQueryData(taskQueryKey(task.id), task);
}

/** Patch one task everywhere it may already appear in the cache. */
export function patchTaskInAllListCaches(
  queryClient: QueryClient,
  task: TaskWithLabels,
) {
  const patch = (current: TaskWithLabels[] | undefined) =>
    patchTaskInList(current, task);

  queryClient.setQueryData(
    inboxTasksQueryKey(task.workspaceId, false),
    patch,
  );
  queryClient.setQueryData(
    inboxTasksQueryKey(task.workspaceId, true),
    patch,
  );

  if (task.projectId) {
    queryClient.setQueryData(
      projectTasksQueryKey(task.projectId, false),
      patch,
    );
    queryClient.setQueryData(
      projectTasksQueryKey(task.projectId, true),
      patch,
    );
  }

  if (task.parentTaskId) {
    queryClient.setQueryData(subtasksQueryKey(task.parentTaskId), patch);
  }

  patchFilteredTaskLists(queryClient, (current) =>
    patchTaskInList(current, task) ?? current,
  );

  queryClient.setQueryData(taskQueryKey(task.id), task);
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
  _inboxTasksQueryKey?: unknown,
  _projectTasksQueryKey?: unknown,
  _taskQueryKey?: unknown,
) {
  appendTaskToAllListCaches(queryClient, task);
}

export function invalidateAllTaskQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["tasks"] });
}

export function remapOptimisticTaskIdInAllListCaches(
  queryClient: QueryClient,
  optimisticId: string,
  serverTask: TaskWithLabels,
) {
  replaceOptimisticTaskInAllListCaches(queryClient, optimisticId, serverTask);
}
