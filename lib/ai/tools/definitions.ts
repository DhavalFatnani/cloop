import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import {
  bulkRescheduleToolSchema,
  completeTaskToolSchema,
  createProjectToolSchema,
  createTaskToolSchema,
  deleteTaskToolSchema,
  getTaskToolSchema,
  listLabelsToolSchema,
  listProjectsToolSchema,
  listTasksToolSchema,
  listTodayToolSchema,
  listWorkspacesToolSchema,
  moveTaskToolSchema,
  rescheduleTaskToolSchema,
  searchTasksToolSchema,
  updateTaskToolSchema,
} from "@/lib/ai/tools/schemas";

type ToolDef = {
  name: string;
  description: string;
  schema: z.ZodObject<z.ZodRawShape>;
};

export const ASSISTANT_TOOL_DEFS: ToolDef[] = [
  {
    name: "list_tasks",
    description:
      "List tasks in a workspace with optional filters (inbox, project, labels, priority, search, due range).",
    schema: listTasksToolSchema,
  },
  {
    name: "get_task",
    description: "Get a single task by id with labels and scheduling fields.",
    schema: getTaskToolSchema,
  },
  {
    name: "create_task",
    description:
      "Create a task. Use parentTaskId for subtasks. Omit projectId for inbox.",
    schema: createTaskToolSchema,
  },
  {
    name: "update_task",
    description: "Update task fields including title, dates, priority, labels.",
    schema: updateTaskToolSchema,
  },
  {
    name: "complete_task",
    description: "Mark a task complete or incomplete.",
    schema: completeTaskToolSchema,
  },
  {
    name: "delete_task",
    description:
      "Permanently delete a task. Requires confirmed=true after the user explicitly agrees.",
    schema: deleteTaskToolSchema,
  },
  {
    name: "move_task",
    description:
      "Move a task to a project/section or inbox (set toInbox=true).",
    schema: moveTaskToolSchema,
  },
  {
    name: "reschedule_task",
    description: "Move a task's due date to dateKey (YYYY-MM-DD).",
    schema: rescheduleTaskToolSchema,
  },
  {
    name: "bulk_reschedule",
    description: "Reschedule multiple tasks to the same dateKey.",
    schema: bulkRescheduleToolSchema,
  },
  {
    name: "list_projects",
    description: "List projects in the active workspace.",
    schema: listProjectsToolSchema,
  },
  {
    name: "create_project",
    description: "Create a project in the active workspace.",
    schema: createProjectToolSchema,
  },
  {
    name: "list_labels",
    description: "List labels in the active workspace.",
    schema: listLabelsToolSchema,
  },
  {
    name: "search_tasks",
    description: "Full-text search task titles and notes.",
    schema: searchTasksToolSchema,
  },
  {
    name: "list_today_overdue",
    description:
      "List overdue and due-today tasks. Optional workspaceId for another owned workspace.",
    schema: listTodayToolSchema,
  },
  {
    name: "list_workspaces",
    description: "List all workspaces the user can access.",
    schema: listWorkspacesToolSchema,
  },
];

function toAnthropicSchema(schema: z.ZodObject<z.ZodRawShape>) {
  const json = { ...schema.toJSONSchema() } as Record<string, unknown>;
  delete json.$schema;
  return json as Anthropic.Tool.InputSchema;
}

export const ASSISTANT_TOOLS: Anthropic.Tool[] = ASSISTANT_TOOL_DEFS.map((tool) => ({
  name: tool.name,
  description: tool.description,
  input_schema: toAnthropicSchema(tool.schema),
}));

export const ASSISTANT_TOOL_SCHEMAS = new Map(
  ASSISTANT_TOOL_DEFS.map((tool) => [tool.name, tool.schema]),
);

export const ASSISTANT_TOOL_NAMES = ASSISTANT_TOOL_DEFS.map((tool) => tool.name);
