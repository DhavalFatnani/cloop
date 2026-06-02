"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { TaskWithLabels } from "@/lib/task-types";
import {
  getClientSchedulingParams,
  invalidateScheduledTaskQueries,
  todayTasksQueryKey,
  upcomingTasksQueryKey,
} from "@/lib/scheduling/client";
import { evaluateTaskCompletionCelebration } from "@/lib/celebrate";
import { getCelebrationOptions } from "@/lib/celebrate/preferences";
import {
  registerBulkCompleteUndo,
  registerBulkDeleteUndo,
} from "@/lib/undo/register-task-undo";
import type {
  RescheduleTaskInput,
  TodayTasksResult,
  UpcomingTasksResult,
} from "@/lib/validations/scheduling";
import type { CompleteTaskInput, UpdateTaskInput } from "@/lib/validations/task";
import {
  applyCreatedTaskToCache,
  completeTaskRequest,
  updateTaskRequest,
} from "@/hooks/use-tasks";
import { offlineJsonMutate, throwIfNotOk } from "@/lib/api/offline-mutate";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";
import { deleteTaskRequest } from "@/lib/tasks/api-client";

async function fetchTodayTasks(
  workspaceId: string,
  asOf: string,
  tzOffset: number,
): Promise<TodayTasksResult> {
  const params = new URLSearchParams({
    workspaceId,
    asOf,
    tzOffset: String(tzOffset),
  });
  const response = await fetch(`/api/tasks/today?${params}`);
  if (!response.ok) throw new Error("Failed to load today tasks");
  return (await response.json()) as TodayTasksResult;
}

async function fetchUpcomingTasks(
  workspaceId: string,
  asOf: string,
  tzOffset: number,
): Promise<UpcomingTasksResult> {
  const params = new URLSearchParams({
    workspaceId,
    asOf,
    tzOffset: String(tzOffset),
  });
  const response = await fetch(`/api/tasks/upcoming?${params}`);
  if (!response.ok) throw new Error("Failed to load upcoming tasks");
  return (await response.json()) as UpcomingTasksResult;
}

async function rescheduleTaskRequest(
  input: RescheduleTaskInput,
): Promise<TaskWithLabels> {
  const response = await offlineJsonMutate("/api/tasks/reschedule", {
    method: "POST",
    body: input,
  });
  await throwIfNotOk(response, "Failed to reschedule task");
  const data = (await response.json()) as { task: TaskWithLabels };
  return data.task;
}

function patchTodayResult(
  data: TodayTasksResult,
  ids: string[],
  op: "complete" | "delete",
): TodayTasksResult {
  const idSet = new Set(ids);
  const patchList = (tasks: TaskWithLabels[]) => {
    if (op === "delete") {
      return tasks.filter((task) => !idSet.has(task.id));
    }
    return tasks.map((task) =>
      idSet.has(task.id) ? { ...task, isCompleted: true } : task,
    );
  };

  return {
    ...data,
    overdue: patchList(data.overdue),
    today: patchList(data.today),
    completedTodayCount:
      op === "complete"
        ? data.completedTodayCount + ids.length
        : data.completedTodayCount,
  };
}

function useScheduledTaskMutations(workspaceId: string | null) {
  const queryClient = useQueryClient();
  const { asOf, tzOffset } = getClientSchedulingParams();

  const invalidate = () => {
    if (!workspaceId) return;
    invalidateScheduledTaskQueries(queryClient, workspaceId);
    void queryClient.invalidateQueries({ queryKey: ["tasks"] });
  };

  const completeMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: CompleteTaskInput }) =>
      completeTaskRequest(id, input),
    onSuccess: (task, vars) => {
      if (vars.input.isCompleted) {
        evaluateTaskCompletionCelebration(
          queryClient,
          task,
          true,
          getCelebrationOptions(queryClient),
        );
      }
      applyCreatedTaskToCache(queryClient, task);
      invalidate();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      updateTaskRequest(id, input),
    onSuccess: () => invalidate(),
  });

  const rescheduleMutation = useMutation({
    mutationFn: rescheduleTaskRequest,
    onSuccess: () => invalidate(),
  });

  const todayKey = todayTasksQueryKey(workspaceId, asOf, tzOffset);

  const bulkCompleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.all(
        ids.map((id) => completeTaskRequest(id, { isCompleted: true })),
      );
      return results;
    },
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: todayKey });
      const previous = queryClient.getQueryData<TodayTasksResult>(todayKey);
      const existing =
        previous?.overdue
          .concat(previous.today)
          .filter((item) => ids.includes(item.id) && !item.isCompleted) ?? [];
      if (previous) {
        queryClient.setQueryData(
          todayKey,
          patchTodayResult(previous, ids, "complete"),
        );
      }
      return { previous, existing };
    },
    onError: (error, _ids, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(todayKey, context.previous);
      }
    },
    onSuccess: (tasks, _ids, context) => {
      if (context?.existing?.length) {
        registerBulkCompleteUndo(queryClient, context.existing);
      }
      const lastTask = tasks.at(-1);
      if (lastTask) {
        evaluateTaskCompletionCelebration(
          queryClient,
          lastTask,
          true,
          getCelebrationOptions(queryClient),
        );
      }
      invalidate();
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => deleteTaskRequest(id)));
    },
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: todayKey });
      const previous = queryClient.getQueryData<TodayTasksResult>(todayKey);
      const existing =
        previous?.overdue
          .concat(previous.today)
          .filter((item) => ids.includes(item.id)) ?? [];
      if (previous) {
        queryClient.setQueryData(
          todayKey,
          patchTodayResult(previous, ids, "delete"),
        );
      }
      return { previous, existing };
    },
    onError: (error, _ids, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(todayKey, context.previous);
      }
    },
    onSuccess: (_void, _ids, context) => {
      if (context?.existing?.length) {
        registerBulkDeleteUndo(queryClient, context.existing);
      }
      invalidate();
    },
  });

  return {
    completeTask: completeMutation.mutateAsync,
    updateTask: updateMutation.mutateAsync,
    rescheduleTask: rescheduleMutation.mutateAsync,
    bulkCompleteTasks: bulkCompleteMutation.mutateAsync,
    bulkDeleteTasks: bulkDeleteMutation.mutateAsync,
    isBulkPending:
      bulkCompleteMutation.isPending || bulkDeleteMutation.isPending,
    tzOffset,
    asOf,
  };
}

export function useTodayTasks(workspaceId: string | null) {
  const { asOf, tzOffset } = getClientSchedulingParams();
  const mutations = useScheduledTaskMutations(workspaceId);

  const query = useQuery({
    queryKey: todayTasksQueryKey(workspaceId, asOf, tzOffset),
    queryFn: () => fetchTodayTasks(workspaceId!, asOf, tzOffset),
    enabled: !!workspaceId,
  });

  return {
    overdue: query.data?.overdue ?? [],
    today: query.data?.today ?? [],
    completedTodayCount: query.data?.completedTodayCount ?? 0,
    isLoading: query.isLoading,
    ...mutations,
  };
}

export function useUpcomingTasks(workspaceId: string | null) {
  const { asOf, tzOffset } = getClientSchedulingParams();
  const mutations = useScheduledTaskMutations(workspaceId);

  const query = useQuery({
    queryKey: upcomingTasksQueryKey(workspaceId, asOf, tzOffset),
    queryFn: () => fetchUpcomingTasks(workspaceId!, asOf, tzOffset),
    enabled: !!workspaceId,
  });

  return {
    days: query.data?.days ?? [],
    isLoading: query.isLoading,
    ...mutations,
  };
}
