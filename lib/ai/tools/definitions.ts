import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import {
  addUrlAttachmentToolSchema,
  bulkRescheduleToolSchema,
  completeTaskToolSchema,
  createLabelToolSchema,
  createProjectToolSchema,
  createReminderToolSchema,
  createSavedFilterToolSchema,
  createSectionToolSchema,
  createTaskToolSchema,
  createWorkspaceToolSchema,
  deleteLabelToolSchema,
  deleteProjectToolSchema,
  deleteReminderToolSchema,
  deleteSavedFilterToolSchema,
  deleteSectionToolSchema,
  deleteTaskAttachmentToolSchema,
  deleteTaskToolSchema,
  deleteWorkspaceToolSchema,
  getProjectToolSchema,
  getTaskToolSchema,
  listLabelsToolSchema,
  listProjectsToolSchema,
  listRemindersToolSchema,
  listSavedFiltersToolSchema,
  listSectionsToolSchema,
  listTaskAttachmentsToolSchema,
  listTasksToolSchema,
  listTodayToolSchema,
  listUpcomingToolSchema,
  listWorkspacesToolSchema,
  moveTaskToolSchema,
  reorderTasksToolSchema,
  rescheduleTaskToolSchema,
  searchTasksToolSchema,
  updateLabelToolSchema,
  updateProjectToolSchema,
  updateSavedFilterToolSchema,
  updateSectionToolSchema,
  updateTaskToolSchema,
  updateWorkspaceToolSchema,
} from "@/lib/ai/tools/schemas";

type ToolDef = {
  name: string;
  description: string;
  schema: z.ZodObject<z.ZodRawShape>;
};

/** All assistant + MCP tools. Add schemas in schemas.ts and handlers in dispatch/. */
export const ASSISTANT_TOOL_DEFS: ToolDef[] = [
  // Tasks
  {
    name: "list_tasks",
    description:
      "List tasks with filters: inbox, projectId, sectionId, parentTaskId (subtasks), labels, priority, energy, search, due range, sort.",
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
      "Create a task. Use parentTaskId for subtasks. Omit projectId for inbox. Use sectionId inside a project.",
    schema: createTaskToolSchema,
  },
  {
    name: "update_task",
    description: "Update task fields including title, dates, priority, labels, project, section.",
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
    description: "Move a task to a project/section or inbox (set toInbox=true).",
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
    name: "reorder_tasks",
    description:
      "Reorder tasks and optionally move them between sections. Each item needs id, position, optional sectionId.",
    schema: reorderTasksToolSchema,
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
    name: "list_upcoming",
    description: "List tasks due in the next 7 days grouped by day.",
    schema: listUpcomingToolSchema,
  },
  // Projects
  {
    name: "list_projects",
    description: "List projects in the active workspace.",
    schema: listProjectsToolSchema,
  },
  {
    name: "get_project",
    description: "Get a single project by id.",
    schema: getProjectToolSchema,
  },
  {
    name: "create_project",
    description: "Create a project in the active workspace.",
    schema: createProjectToolSchema,
  },
  {
    name: "update_project",
    description:
      "Update a project: rename, archive/unarchive, change icon/color/view, or move in hierarchy.",
    schema: updateProjectToolSchema,
  },
  {
    name: "delete_project",
    description:
      "Permanently delete a project. Requires confirmed=true after explicit user confirmation.",
    schema: deleteProjectToolSchema,
  },
  // Sections
  {
    name: "list_sections",
    description: "List sections in a project (list/board views).",
    schema: listSectionsToolSchema,
  },
  {
    name: "create_section",
    description: "Create a section inside a project.",
    schema: createSectionToolSchema,
  },
  {
    name: "update_section",
    description: "Rename a section.",
    schema: updateSectionToolSchema,
  },
  {
    name: "delete_section",
    description:
      "Delete a section. Requires confirmed=true after explicit user confirmation.",
    schema: deleteSectionToolSchema,
  },
  // Labels
  {
    name: "list_labels",
    description: "List labels in the active workspace.",
    schema: listLabelsToolSchema,
  },
  {
    name: "create_label",
    description: "Create a label in the active workspace.",
    schema: createLabelToolSchema,
  },
  {
    name: "update_label",
    description: "Rename or recolor a label.",
    schema: updateLabelToolSchema,
  },
  {
    name: "delete_label",
    description:
      "Delete a label. Requires confirmed=true after explicit user confirmation.",
    schema: deleteLabelToolSchema,
  },
  // Workspaces
  {
    name: "list_workspaces",
    description: "List all workspaces the user can access.",
    schema: listWorkspacesToolSchema,
  },
  {
    name: "create_workspace",
    description: "Create a new workspace.",
    schema: createWorkspaceToolSchema,
  },
  {
    name: "update_workspace",
    description: "Rename a workspace.",
    schema: updateWorkspaceToolSchema,
  },
  {
    name: "delete_workspace",
    description:
      "Delete a workspace. Requires confirmed=true after explicit user confirmation.",
    schema: deleteWorkspaceToolSchema,
  },
  // Saved filters
  {
    name: "list_saved_filters",
    description: "List saved task filters in the active workspace.",
    schema: listSavedFiltersToolSchema,
  },
  {
    name: "create_saved_filter",
    description: "Create a saved filter with a reusable query definition.",
    schema: createSavedFilterToolSchema,
  },
  {
    name: "update_saved_filter",
    description: "Update a saved filter name or query.",
    schema: updateSavedFilterToolSchema,
  },
  {
    name: "delete_saved_filter",
    description:
      "Delete a saved filter. Requires confirmed=true after explicit user confirmation.",
    schema: deleteSavedFilterToolSchema,
  },
  // Reminders
  {
    name: "list_reminders",
    description: "List reminders scheduled for a task.",
    schema: listRemindersToolSchema,
  },
  {
    name: "create_reminder",
    description:
      "Schedule a reminder on a task. Provide remindAt (ISO datetime) or relativeOffsetMinutes.",
    schema: createReminderToolSchema,
  },
  {
    name: "delete_reminder",
    description:
      "Delete a reminder. Requires confirmed=true after explicit user confirmation.",
    schema: deleteReminderToolSchema,
  },
  // Attachments
  {
    name: "list_task_attachments",
    description: "List file and URL attachments on a task.",
    schema: listTaskAttachmentsToolSchema,
  },
  {
    name: "add_url_attachment",
    description: "Attach a URL to a task (link preview is fetched automatically).",
    schema: addUrlAttachmentToolSchema,
  },
  {
    name: "delete_task_attachment",
    description:
      "Remove an attachment from a task. Requires confirmed=true after explicit user confirmation.",
    schema: deleteTaskAttachmentToolSchema,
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
