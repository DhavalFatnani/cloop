export function inboxTasksQueryKey(
  workspaceId: string | null,
  includeCompleted: boolean,
) {
  return ["tasks", "inbox", workspaceId, includeCompleted] as const;
}

export function projectTasksQueryKey(
  projectId: string | null,
  includeCompleted: boolean,
) {
  return ["tasks", "project", projectId, includeCompleted] as const;
}

export function subtasksQueryKey(parentTaskId: string | null) {
  return ["tasks", "subtasks", parentTaskId] as const;
}

export function taskQueryKey(taskId: string | null) {
  return ["tasks", "detail", taskId] as const;
}
