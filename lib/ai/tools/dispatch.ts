import {
  completeTask,
  createLabel,
  createProject,
  createSavedFilter,
  createSection,
  createTask,
  createUrlAttachment,
  createWorkspace,
  deleteLabel,
  deleteProject,
  deleteSavedFilter,
  deleteSection,
  deleteTask,
  deleteTaskAttachment,
  deleteWorkspace,
  getProject,
  getSavedFilter,
  getTask,
  listLabels,
  listProjects,
  listSavedFilters,
  listSections,
  listTaskAttachments,
  listTodayTasks,
  listUpcomingTasks,
  listWorkspaces,
  queryTasks,
  reorderTasks,
  requireLabelAccess,
  requireWorkspaceAccess,
  rescheduleTask,
  searchTasks,
  updateLabel,
  updateProject,
  updateSavedFilter,
  updateSection,
  updateTask,
  updateWorkspace,
} from "@/lib/tasks";
import {
  createReminder,
  deleteReminder,
  listRemindersForTask,
} from "@/lib/reminders";
import type { AssistantToolContext } from "@/lib/ai/tools/execute";
import {
  serializeAttachment,
  serializeLabel,
  serializeProject,
  serializeReminder,
  serializeSavedFilter,
  serializeSection,
  serializeWorkspace,
} from "@/lib/ai/tools/entities";
import {
  resolveLabelIds,
  resolveLabelIdsByNames,
  serializeTask,
  serializeTasks,
} from "@/lib/ai/tools/serialize";
import { ForbiddenError } from "@/lib/tasks/errors";

function requireConfirmed(input: Record<string, unknown>, action: string) {
  if (!(input.confirmed as boolean)) {
    return {
      error: `${action} requires confirmed=true after the user explicitly confirms.`,
    };
  }
  return null;
}

async function assertTaskInWorkspace(
  userId: string,
  workspaceId: string,
  taskId: string,
) {
  const task = await getTask(userId, taskId);
  if (task.workspaceId !== workspaceId) {
    throw new ForbiddenError("Task is outside the active workspace");
  }
  return task;
}

async function assertProjectInWorkspace(
  userId: string,
  workspaceId: string,
  projectId: string,
) {
  const project = await getProject(userId, projectId);
  if (project.workspaceId !== workspaceId) {
    throw new ForbiddenError("Project is outside the active workspace");
  }
  return project;
}

async function assertSectionInWorkspace(
  userId: string,
  workspaceId: string,
  sectionId: string,
) {
  const section = await updateSection(userId, sectionId, {});
  const project = await getProject(userId, section.projectId);
  if (project.workspaceId !== workspaceId) {
    throw new ForbiddenError("Section is outside the active workspace");
  }
  return section;
}

export async function dispatchAssistantTool(
  context: AssistantToolContext,
  name: string,
  input: Record<string, unknown>,
): Promise<unknown> {
  const { userId, workspaceId, tzOffset, asOf } = context;

  switch (name) {
    case "list_tasks": {
      const labelIds = input.labelNames
        ? await resolveLabelIdsByNames(
            userId,
            workspaceId,
            input.labelNames as string[],
          )
        : undefined;
      const tasks = await queryTasks(userId, {
        workspaceId,
        inbox: input.inbox as boolean | undefined,
        projectId: input.projectId as string | undefined,
        sectionId: input.sectionId as string | undefined,
        parentTaskId: input.parentTaskId as string | undefined,
        labelIds,
        priorities: input.priorities as number[] | undefined,
        energy: input.energy as "low" | "medium" | "high" | undefined,
        search: input.search as string | undefined,
        includeCompleted: input.includeCompleted as boolean | undefined,
        dueBefore: input.dueBefore as string | undefined,
        dueAfter: input.dueAfter as string | undefined,
        sortBy: input.sortBy as
          | "position"
          | "dueDate"
          | "priority"
          | "createdAt"
          | undefined,
        sortOrder: input.sortOrder as "asc" | "desc" | undefined,
      });
      const limit = (input.limit as number | undefined) ?? 30;
      return {
        count: tasks.length,
        tasks: serializeTasks(tasks.slice(0, limit)),
      };
    }

    case "get_task": {
      const task = await assertTaskInWorkspace(
        userId,
        workspaceId,
        input.taskId as string,
      );
      return { task: serializeTask(task) };
    }

    case "create_task": {
      const labelIds = await resolveLabelIds(
        userId,
        workspaceId,
        input.labelNames as string[] | undefined,
      );
      const task = await createTask(userId, {
        workspaceId,
        title: input.title as string,
        projectId: (input.projectId as string | null | undefined) ?? null,
        sectionId: (input.sectionId as string | null | undefined) ?? null,
        parentTaskId: (input.parentTaskId as string | null | undefined) ?? null,
        description: (input.description as string | null | undefined) ?? null,
        dueDate: (input.dueDate as string | null | undefined) ?? null,
        deadline: (input.deadline as string | null | undefined) ?? null,
        priority: input.priority as number | undefined,
        estimatedMinutes:
          (input.estimatedMinutes as number | null | undefined) ?? null,
        energy: (input.energy as "low" | "medium" | "high" | null) ?? null,
        labelIds,
      });
      return { task: serializeTask(task) };
    }

    case "update_task": {
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      const labelIds =
        input.labelNames !== undefined
          ? await resolveLabelIds(
              userId,
              workspaceId,
              input.labelNames as string[],
            )
          : undefined;
      const task = await updateTask(userId, input.taskId as string, {
        title: input.title as string | undefined,
        description: input.description as string | null | undefined,
        dueDate: input.dueDate as string | null | undefined,
        dueHasTime: input.dueHasTime as boolean | undefined,
        deadline: input.deadline as string | null | undefined,
        priority: input.priority as number | undefined,
        estimatedMinutes: input.estimatedMinutes as number | null | undefined,
        energy: input.energy as "low" | "medium" | "high" | null | undefined,
        projectId: input.projectId as string | null | undefined,
        sectionId: input.sectionId as string | null | undefined,
        labelIds,
      });
      return { task: serializeTask(task) };
    }

    case "complete_task": {
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      const task = await completeTask(userId, input.taskId as string, {
        isCompleted: input.isCompleted as boolean,
      });
      return { task: serializeTask(task) };
    }

    case "delete_task": {
      const denied = requireConfirmed(input, "Deletion");
      if (denied) return denied;
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      await deleteTask(userId, input.taskId as string);
      return { ok: true, deletedTaskId: input.taskId };
    }

    case "move_task": {
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      const toInbox = input.toInbox as boolean | undefined;
      const task = await updateTask(userId, input.taskId as string, {
        projectId: toInbox
          ? null
          : (input.projectId as string | null | undefined),
        sectionId: toInbox
          ? null
          : (input.sectionId as string | null | undefined),
      });
      return { task: serializeTask(task) };
    }

    case "reschedule_task": {
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      const task = await rescheduleTask(userId, {
        workspaceId,
        taskId: input.taskId as string,
        dateKey: input.dateKey as string,
        tzOffset,
      });
      return { task: serializeTask(task) };
    }

    case "bulk_reschedule": {
      const taskIds = input.taskIds as string[];
      const results = [];
      for (const taskId of taskIds) {
        const existing = await getTask(userId, taskId);
        if (existing.workspaceId !== workspaceId) continue;
        const task = await rescheduleTask(userId, {
          workspaceId,
          taskId,
          dateKey: input.dateKey as string,
          tzOffset,
        });
        results.push(serializeTask(task));
      }
      return { count: results.length, tasks: results };
    }

    case "reorder_tasks": {
      const tasks = await reorderTasks(userId, {
        workspaceId,
        items: input.items as {
          id: string;
          position: number;
          sectionId?: string | null;
        }[],
      });
      return { tasks: serializeTasks(tasks) };
    }

    case "search_tasks": {
      const tasks = await searchTasks(
        userId,
        workspaceId,
        input.query as string,
        (input.limit as number | undefined) ?? 20,
      );
      return { tasks: serializeTasks(tasks) };
    }

    case "list_today_overdue": {
      const targetWorkspaceId =
        (input.workspaceId as string | undefined) ?? workspaceId;
      await requireWorkspaceAccess(userId, targetWorkspaceId);
      const result = await listTodayTasks(userId, {
        workspaceId: targetWorkspaceId,
        tzOffset,
        asOf,
      });
      return {
        workspaceId: targetWorkspaceId,
        overdue: serializeTasks(result.overdue),
        today: serializeTasks(result.today),
      };
    }

    case "list_upcoming": {
      const targetWorkspaceId =
        (input.workspaceId as string | undefined) ?? workspaceId;
      await requireWorkspaceAccess(userId, targetWorkspaceId);
      const result = await listUpcomingTasks(userId, {
        workspaceId: targetWorkspaceId,
        tzOffset,
        asOf,
      });
      return {
        workspaceId: targetWorkspaceId,
        days: result.days.map((day) => ({
          dateKey: day.dateKey,
          label: day.label,
          tasks: serializeTasks(day.tasks),
        })),
      };
    }

    case "list_projects": {
      const projects = await listProjects(userId, workspaceId, {
        includeArchived: (input.includeArchived as boolean | undefined) ?? false,
      });
      return { projects: projects.map(serializeProject) };
    }

    case "get_project": {
      const project = await assertProjectInWorkspace(
        userId,
        workspaceId,
        input.projectId as string,
      );
      return { project: serializeProject(project) };
    }

    case "create_project": {
      const project = await createProject(userId, {
        workspaceId,
        name: input.name as string,
        parentProjectId:
          (input.parentProjectId as string | null | undefined) ?? null,
        icon: input.icon as Parameters<typeof createProject>[1]["icon"],
        color: input.color as Parameters<typeof createProject>[1]["color"],
      });
      return { project: serializeProject(project) };
    }

    case "update_project": {
      await assertProjectInWorkspace(
        userId,
        workspaceId,
        input.projectId as string,
      );
      const project = await updateProject(userId, input.projectId as string, {
        name: input.name as string | undefined,
        parentProjectId: input.parentProjectId as string | null | undefined,
        icon: input.icon as Parameters<typeof updateProject>[2]["icon"],
        color: input.color as Parameters<typeof updateProject>[2]["color"],
        isArchived: input.isArchived as boolean | undefined,
        defaultView: input.defaultView as "list" | "board" | "calendar" | undefined,
      });
      return { project: serializeProject(project) };
    }

    case "delete_project": {
      const denied = requireConfirmed(input, "Project deletion");
      if (denied) return denied;
      await assertProjectInWorkspace(
        userId,
        workspaceId,
        input.projectId as string,
      );
      await deleteProject(userId, input.projectId as string);
      return { ok: true, deletedProjectId: input.projectId };
    }

    case "list_sections": {
      await assertProjectInWorkspace(
        userId,
        workspaceId,
        input.projectId as string,
      );
      const sections = await listSections(userId, input.projectId as string);
      return { sections: sections.map(serializeSection) };
    }

    case "create_section": {
      await assertProjectInWorkspace(
        userId,
        workspaceId,
        input.projectId as string,
      );
      const section = await createSection(userId, input.projectId as string, {
        name: input.name as string,
      });
      return { section: serializeSection(section) };
    }

    case "update_section": {
      await assertSectionInWorkspace(
        userId,
        workspaceId,
        input.sectionId as string,
      );
      const section = await updateSection(userId, input.sectionId as string, {
        name: input.name as string,
      });
      return { section: serializeSection(section) };
    }

    case "delete_section": {
      const denied = requireConfirmed(input, "Section deletion");
      if (denied) return denied;
      await assertSectionInWorkspace(
        userId,
        workspaceId,
        input.sectionId as string,
      );
      await deleteSection(userId, input.sectionId as string);
      return { ok: true, deletedSectionId: input.sectionId };
    }

    case "list_labels": {
      const labels = await listLabels(userId, workspaceId);
      return { labels: labels.map(serializeLabel) };
    }

    case "create_label": {
      const label = await createLabel(userId, {
        workspaceId,
        name: input.name as string,
        color: input.color as Parameters<typeof createLabel>[1]["color"],
      });
      return { label: serializeLabel(label) };
    }

    case "update_label": {
      const existing = await requireLabelAccess(userId, input.labelId as string);
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError("Label is outside the active workspace");
      }
      const label = await updateLabel(userId, input.labelId as string, {
        name: input.name as string | undefined,
        color: input.color as Parameters<typeof updateLabel>[2]["color"],
      });
      return { label: serializeLabel(label) };
    }

    case "delete_label": {
      const denied = requireConfirmed(input, "Label deletion");
      if (denied) return denied;
      const existing = await requireLabelAccess(userId, input.labelId as string);
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError("Label is outside the active workspace");
      }
      await deleteLabel(userId, input.labelId as string);
      return { ok: true, deletedLabelId: input.labelId };
    }

    case "list_workspaces": {
      const workspaces = await listWorkspaces(userId);
      return {
        workspaces: workspaces.map(serializeWorkspace),
        activeWorkspaceId: workspaceId,
      };
    }

    case "create_workspace": {
      const workspace = await createWorkspace(userId, {
        name: input.name as string,
      });
      return { workspace: serializeWorkspace(workspace) };
    }

    case "update_workspace": {
      await requireWorkspaceAccess(userId, input.workspaceId as string);
      const workspace = await updateWorkspace(userId, input.workspaceId as string, {
        name: input.name as string,
      });
      return { workspace: serializeWorkspace(workspace) };
    }

    case "delete_workspace": {
      const denied = requireConfirmed(input, "Workspace deletion");
      if (denied) return denied;
      await requireWorkspaceAccess(userId, input.workspaceId as string);
      await deleteWorkspace(userId, input.workspaceId as string);
      return { ok: true, deletedWorkspaceId: input.workspaceId };
    }

    case "list_saved_filters": {
      const filters = await listSavedFilters(userId, workspaceId);
      return { filters: filters.map(serializeSavedFilter) };
    }

    case "create_saved_filter": {
      const filter = await createSavedFilter(userId, {
        workspaceId,
        name: input.name as string,
        query: input.query as Record<string, unknown>,
      });
      return { filter: serializeSavedFilter(filter) };
    }

    case "update_saved_filter": {
      const existing = await getSavedFilter(userId, input.filterId as string);
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError("Filter is outside the active workspace");
      }
      const filter = await updateSavedFilter(userId, input.filterId as string, {
        name: input.name as string | undefined,
        query: input.query as Record<string, unknown> | undefined,
      });
      return { filter: serializeSavedFilter(filter) };
    }

    case "delete_saved_filter": {
      const denied = requireConfirmed(input, "Saved filter deletion");
      if (denied) return denied;
      const existing = await getSavedFilter(userId, input.filterId as string);
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError("Filter is outside the active workspace");
      }
      await deleteSavedFilter(userId, input.filterId as string);
      return { ok: true, deletedFilterId: input.filterId };
    }

    case "list_reminders": {
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      const reminders = await listRemindersForTask(userId, input.taskId as string);
      return { reminders: reminders.map(serializeReminder) };
    }

    case "create_reminder": {
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      const reminder = await createReminder(userId, {
        taskId: input.taskId as string,
        remindAt: (input.remindAt as string | null | undefined) ?? null,
        relativeOffsetMinutes:
          (input.relativeOffsetMinutes as number | null | undefined) ?? null,
      });
      return { reminder: serializeReminder(reminder) };
    }

    case "delete_reminder": {
      const denied = requireConfirmed(input, "Reminder deletion");
      if (denied) return denied;
      await deleteReminder(userId, input.reminderId as string);
      return { ok: true, deletedReminderId: input.reminderId };
    }

    case "list_task_attachments": {
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      const attachments = await listTaskAttachments(userId, input.taskId as string);
      return { attachments: attachments.map(serializeAttachment) };
    }

    case "add_url_attachment": {
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      const attachment = await createUrlAttachment(
        userId,
        input.taskId as string,
        input.url as string,
      );
      return { attachment: serializeAttachment(attachment) };
    }

    case "delete_task_attachment": {
      const denied = requireConfirmed(input, "Attachment deletion");
      if (denied) return denied;
      await assertTaskInWorkspace(userId, workspaceId, input.taskId as string);
      await deleteTaskAttachment(
        userId,
        input.taskId as string,
        input.attachmentId as string,
      );
      return { ok: true, deletedAttachmentId: input.attachmentId };
    }

    default:
      return { error: `Unhandled tool: ${name}` };
  }
}
