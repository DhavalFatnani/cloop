import type { QueryClient } from "@tanstack/react-query";
import type { TaskWithLabels } from "@/lib/task-types";
import {
  getClientSchedulingParams,
  todayTasksQueryKey,
} from "@/lib/scheduling/client";
import type { TodayTasksResult } from "@/lib/validations/scheduling";
import {
  MILESTONE_PRIORITY,
  STREAK_MILESTONES,
  type MilestoneEvent,
} from "@/lib/celebrate/types";
import { inboxTasksQueryKey, projectTasksQueryKey } from "@/hooks/use-tasks";

export type CompletionEvaluationInput = {
  task: TaskWithLabels;
  queryClient: QueryClient;
  projectName?: string;
  isFirstEver?: boolean;
};

function countOpenInboxTasks(
  queryClient: QueryClient,
  workspaceId: string,
): number | null {
  const inbox = queryClient.getQueryData<TaskWithLabels[]>(
    inboxTasksQueryKey(workspaceId, false),
  );
  if (inbox) {
    return inbox.filter((item) => !item.isCompleted).length;
  }

  const queries = queryClient.getQueriesData<TaskWithLabels[]>({
    queryKey: ["tasks", "filtered"],
  });

  for (const [key, data] of queries) {
    const keyStr = JSON.stringify(key);
    if (!keyStr.includes('"inbox":true') || !keyStr.includes(workspaceId)) {
      continue;
    }
    if (data) {
      return data.filter((item) => !item.isCompleted).length;
    }
  }

  return null;
}

function isTodayScheduleClear(
  queryClient: QueryClient,
  workspaceId: string,
  excludingTaskId: string,
): boolean {
  const { asOf, tzOffset } = getClientSchedulingParams();
  const data = queryClient.getQueryData<TodayTasksResult>(
    todayTasksQueryKey(workspaceId, asOf, tzOffset),
  );
  if (!data) return false;

  const overdue = data.overdue.filter((item) => item.id !== excludingTaskId);
  const today = data.today.filter((item) => item.id !== excludingTaskId);
  return overdue.length === 0 && today.length === 0;
}

function isProjectComplete(
  queryClient: QueryClient,
  projectId: string,
  excludingTaskId: string,
): boolean {
  const list = queryClient.getQueryData<TaskWithLabels[]>(
    projectTasksQueryKey(projectId, false),
  );
  if (!list) return false;

  return list.every(
    (item) => item.isCompleted || item.id === excludingTaskId,
  );
}

export function detectMilestones(
  input: CompletionEvaluationInput,
): MilestoneEvent[] {
  const { task, queryClient, projectName, isFirstEver } = input;
  const milestones: MilestoneEvent[] = [];
  const workspaceId = task.workspaceId;

  if (isFirstEver) {
    milestones.push({
      kind: "first-completion",
      title: "First loop closed",
      subtitle: "Welcome to Cloop — here's to many more.",
      dedupeKey: "first-completion",
      priority: MILESTONE_PRIORITY["first-completion"],
    });
  }

  if (task.projectId) {
    const complete = isProjectComplete(
      queryClient,
      task.projectId,
      task.id,
    );
    if (complete) {
      milestones.push({
        kind: "project-complete",
        title: "Project complete",
        subtitle: projectName
          ? `${projectName} — every loop closed.`
          : "Every task in this project is done.",
        dedupeKey: `project-complete:${task.projectId}`,
        priority: MILESTONE_PRIORITY["project-complete"],
        meta: { projectName },
      });
    }
  }

  const openInbox = countOpenInboxTasks(queryClient, workspaceId);
  if (openInbox === 0) {
    milestones.push({
      kind: "inbox-zero",
      title: "Inbox zero",
      subtitle: "All loops closed. Enjoy the calm.",
      dedupeKey: `inbox-zero:${workspaceId}`,
      priority: MILESTONE_PRIORITY["inbox-zero"],
    });
  }

  if (isTodayScheduleClear(queryClient, workspaceId, task.id)) {
    milestones.push({
      kind: "today-cleared",
      title: "Today is clear",
      subtitle: "Overdue and due-today — all closed.",
      dedupeKey: `today-cleared:${workspaceId}:${getClientSchedulingParams().asOf}`,
      priority: MILESTONE_PRIORITY["today-cleared"],
    });
  }

  return milestones;
}

export function detectStreakMilestone(streakDays: number): MilestoneEvent | null {
  if (!STREAK_MILESTONES.includes(streakDays as (typeof STREAK_MILESTONES)[number])) {
    return null;
  }

  return {
    kind: "streak",
    title: `${streakDays}-day streak`,
    subtitle: "Consistency compounds. Keep closing loops.",
    dedupeKey: `streak:${streakDays}`,
    priority: MILESTONE_PRIORITY.streak,
    meta: { streakDays },
  };
}
