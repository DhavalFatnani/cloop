import type { Label, Task, TaskAttachment } from "@/lib/db";

export type TaskWithLabels = Task & {
  labels: Label[];
  attachments?: TaskAttachment[];
  attachmentCount?: number;
};

export type TaskListScope =
  | { type: "inbox"; workspaceId: string }
  | { type: "project"; workspaceId: string; projectId: string }
  | { type: "subtasks"; workspaceId: string; parentTaskId: string };
