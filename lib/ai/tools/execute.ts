import {
  completeTask,
  createProject,
  createTask,
  deleteTask,
  getTask,
  listLabels,
  listProjects,
  listTodayTasks,
  listWorkspaces,
  queryTasks,
  requireWorkspaceAccess,
  rescheduleTask,
  searchTasks,
  updateTask,
} from "@/lib/tasks";
import { ASSISTANT_TOOL_SCHEMAS } from "@/lib/ai/tools/definitions";
import {
  resolveLabelIds,
  resolveLabelIdsByNames,
  serializeTask,
  serializeTasks,
} from "@/lib/ai/tools/serialize";
import { ForbiddenError } from "@/lib/tasks/errors";

export type AssistantToolContext = {
  userId: string;
  workspaceId: string;
  workspaceName: string;
  tzOffset: number;
  asOf: string;
};

export async function executeAssistantTool(
  context: AssistantToolContext,
  name: string,
  input: unknown,
): Promise<unknown> {
  const schema = ASSISTANT_TOOL_SCHEMAS.get(name);
  if (!schema) {
    return { error: `Unknown tool: ${name}` };
  }

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid tool input", details: parsed.error.flatten() };
  }

  try {
    return await dispatchTool(context, name, parsed.data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Tool execution failed";
    return { error: message };
  }
}

async function dispatchTool(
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
        labelIds,
        priorities: input.priorities as number[] | undefined,
        search: input.search as string | undefined,
        includeCompleted: input.includeCompleted as boolean | undefined,
        dueBefore: input.dueBefore as string | undefined,
        dueAfter: input.dueAfter as string | undefined,
        sortBy: "dueDate",
        sortOrder: "asc",
      });
      const limit = (input.limit as number | undefined) ?? 30;
      return {
        count: tasks.length,
        tasks: serializeTasks(tasks.slice(0, limit)),
      };
    }

    case "get_task": {
      const task = await getTask(userId, input.taskId as string);
      if (task.workspaceId !== workspaceId) {
        throw new ForbiddenError("Task is outside the active workspace");
      }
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
      const existing = await getTask(userId, input.taskId as string);
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError("Task is outside the active workspace");
      }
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
      const existing = await getTask(userId, input.taskId as string);
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError("Task is outside the active workspace");
      }
      const task = await completeTask(userId, input.taskId as string, {
        isCompleted: input.isCompleted as boolean,
      });
      return { task: serializeTask(task) };
    }

    case "delete_task": {
      if (!(input.confirmed as boolean)) {
        return {
          error:
            "Deletion requires confirmed=true after the user explicitly confirms.",
        };
      }
      const existing = await getTask(userId, input.taskId as string);
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError("Task is outside the active workspace");
      }
      await deleteTask(userId, input.taskId as string);
      return { ok: true, deletedTaskId: input.taskId };
    }

    case "move_task": {
      const existing = await getTask(userId, input.taskId as string);
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError("Task is outside the active workspace");
      }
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
      const existing = await getTask(userId, input.taskId as string);
      if (existing.workspaceId !== workspaceId) {
        throw new ForbiddenError("Task is outside the active workspace");
      }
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

    case "list_projects": {
      const projects = await listProjects(userId, workspaceId, {
        includeArchived: (input.includeArchived as boolean | undefined) ?? false,
      });
      return {
        projects: projects.map((project) => ({
          id: project.id,
          name: project.name,
          parentProjectId: project.parentProjectId,
          isArchived: project.isArchived,
          defaultView: project.defaultView,
        })),
      };
    }

    case "create_project": {
      const project = await createProject(userId, {
        workspaceId,
        name: input.name as string,
        parentProjectId:
          (input.parentProjectId as string | null | undefined) ?? null,
      });
      return {
        project: {
          id: project.id,
          name: project.name,
          parentProjectId: project.parentProjectId,
        },
      };
    }

    case "list_labels": {
      const labels = await listLabels(userId, workspaceId);
      return {
        labels: labels.map((label) => ({
          id: label.id,
          name: label.name,
          color: label.color,
        })),
      };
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

    case "list_workspaces": {
      const workspaces = await listWorkspaces(userId);
      return {
        workspaces: workspaces.map((workspace) => ({
          id: workspace.id,
          name: workspace.name,
          isDefault: workspace.isDefault,
        })),
        activeWorkspaceId: workspaceId,
      };
    }

    default:
      return { error: `Unhandled tool: ${name}` };
  }
}
