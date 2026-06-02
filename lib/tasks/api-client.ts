import type { TaskAttachment } from "@/lib/db";
import type { TaskWithLabels } from "@/lib/task-types";
import { fetchWithOfflineQueue } from "@/lib/offline/mutation-queue";
import type {
  CompleteTaskInput,
  CreateTaskInput,
  ReorderTasksInput,
  UpdateTaskInput,
} from "@/lib/validations/task";

async function parseError(response: Response, fallback: string): Promise<never> {
  const data = (await response.json()) as { error?: string };
  throw new Error(data.error ?? fallback);
}

export async function fetchInboxTasks(
  workspaceId: string,
  includeCompleted: boolean,
): Promise<TaskWithLabels[]> {
  const params = new URLSearchParams({
    workspaceId,
    inbox: "true",
    includeCompleted: String(includeCompleted),
  });
  const response = await fetch(`/api/tasks?${params}`);
  if (!response.ok) throw new Error("Failed to load inbox tasks");
  const data = (await response.json()) as { tasks: TaskWithLabels[] };
  return data.tasks;
}

export function openTasksQueryKey(workspaceId: string | null) {
  return ["tasks", "open", workspaceId] as const;
}

/** All incomplete top-level tasks in a workspace (inbox, projects, scheduled). */
export async function fetchOpenTasks(
  workspaceId: string,
): Promise<TaskWithLabels[]> {
  const params = new URLSearchParams({
    workspaceId,
    includeCompleted: "false",
  });
  const response = await fetch(`/api/tasks?${params}`);
  if (!response.ok) throw new Error("Failed to load tasks");
  const data = (await response.json()) as { tasks: TaskWithLabels[] };
  return data.tasks;
}

export async function fetchProjectTasks(
  workspaceId: string,
  projectId: string,
  includeCompleted: boolean,
): Promise<TaskWithLabels[]> {
  const params = new URLSearchParams({
    workspaceId,
    projectId,
    includeCompleted: String(includeCompleted),
  });
  const response = await fetch(`/api/tasks?${params}`);
  if (!response.ok) throw new Error("Failed to load project tasks");
  const data = (await response.json()) as { tasks: TaskWithLabels[] };
  return data.tasks;
}

export async function fetchSubtasks(
  workspaceId: string,
  parentTaskId: string,
): Promise<TaskWithLabels[]> {
  const params = new URLSearchParams({
    workspaceId,
    parentTaskId,
    includeCompleted: "true",
  });
  const response = await fetch(`/api/tasks?${params}`);
  if (!response.ok) throw new Error("Failed to load subtasks");
  const data = (await response.json()) as { tasks: TaskWithLabels[] };
  return data.tasks;
}

export async function fetchTask(taskId: string): Promise<TaskWithLabels> {
  const response = await fetch(`/api/tasks/${taskId}`);
  if (!response.ok) throw new Error("Failed to load task");
  const data = (await response.json()) as { task: TaskWithLabels };
  return data.task;
}

export async function createTaskRequest(
  input: CreateTaskInput,
  options?: { clientId?: string },
): Promise<TaskWithLabels> {
  const response = await fetchWithOfflineQueue("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    clientId: options?.clientId,
  });
  if (!response.ok) await parseError(response, "Failed to create task");
  const data = (await response.json()) as { task: TaskWithLabels };
  return data.task;
}

export async function updateTaskRequest(
  taskId: string,
  input: UpdateTaskInput,
): Promise<TaskWithLabels> {
  const response = await fetchWithOfflineQueue(`/api/tasks/${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await parseError(response, "Failed to update task");
  const data = (await response.json()) as { task: TaskWithLabels };
  return data.task;
}

export async function completeTaskRequest(
  taskId: string,
  input: CompleteTaskInput,
): Promise<TaskWithLabels> {
  const response = await fetchWithOfflineQueue(`/api/tasks/${taskId}/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await parseError(response, "Failed to update task");
  const data = (await response.json()) as { task: TaskWithLabels };
  return data.task;
}

export async function deleteTaskRequest(taskId: string): Promise<void> {
  const response = await fetchWithOfflineQueue(`/api/tasks/${taskId}`, {
    method: "DELETE",
  });
  if (!response.ok) await parseError(response, "Failed to delete task");
}

export async function reorderTasksRequest(
  input: ReorderTasksInput,
): Promise<TaskWithLabels[]> {
  const response = await fetchWithOfflineQueue("/api/tasks/reorder", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) await parseError(response, "Failed to reorder tasks");
  const data = (await response.json()) as { tasks: TaskWithLabels[] };
  return data.tasks;
}

export async function searchTasksRequest(
  workspaceId: string,
  q: string,
): Promise<TaskWithLabels[]> {
  const params = new URLSearchParams({ workspaceId, q });
  const response = await fetch(`/api/tasks/search?${params}`);
  if (!response.ok) throw new Error("Failed to search tasks");
  const data = (await response.json()) as { tasks: TaskWithLabels[] };
  return data.tasks;
}

export function taskAttachmentsQueryKey(taskId: string | null) {
  return ["task-attachments", taskId] as const;
}

export async function fetchTaskAttachments(
  taskId: string,
): Promise<TaskAttachment[]> {
  const response = await fetch(`/api/tasks/${taskId}/attachments`);
  if (!response.ok) throw new Error("Failed to load attachments");
  const data = (await response.json()) as { attachments: TaskAttachment[] };
  return data.attachments;
}

export async function uploadTaskAttachmentRequest(
  taskId: string,
  file: File,
): Promise<TaskAttachment> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`/api/tasks/${taskId}/attachments`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) await parseError(response, "Failed to upload file");
  const data = (await response.json()) as { attachment: TaskAttachment };
  return data.attachment;
}

export async function addUrlAttachmentRequest(
  taskId: string,
  url: string,
): Promise<TaskAttachment> {
  const response = await fetch(`/api/tasks/${taskId}/attachments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (!response.ok) await parseError(response, "Failed to add link");
  const data = (await response.json()) as { attachment: TaskAttachment };
  return data.attachment;
}

export type LinkPreviewResult = {
  url: string;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  siteName: string | null;
  faviconUrl: string | null;
};

export async function fetchLinkPreviewRequest(
  url: string,
): Promise<LinkPreviewResult> {
  const response = await fetch("/api/link-preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (!response.ok) await parseError(response, "Failed to fetch link preview");
  const data = (await response.json()) as { preview: LinkPreviewResult };
  return data.preview;
}

export async function deleteTaskAttachmentRequest(
  taskId: string,
  attachmentId: string,
): Promise<void> {
  const response = await fetchWithOfflineQueue(
    `/api/tasks/${taskId}/attachments/${attachmentId}`,
    { method: "DELETE" },
  );
  if (!response.ok) await parseError(response, "Failed to remove attachment");
}

/** Build create payload to restore a deleted task (undo). */
export function taskToCreateInput(task: TaskWithLabels): CreateTaskInput {
  return {
    workspaceId: task.workspaceId,
    title: task.title,
    projectId: task.projectId,
    sectionId: task.sectionId,
    parentTaskId: task.parentTaskId,
    description: task.description,
    dueDate: task.dueDate
      ? new Date(task.dueDate).toISOString()
      : null,
    dueHasTime: task.dueHasTime,
    deadline: task.deadline,
    priority: task.priority,
    estimatedMinutes: task.estimatedMinutes,
    energy: task.energy,
    recurrenceRule: task.recurrenceRule,
    labelIds: task.labels.map((label) => label.id),
  };
}
