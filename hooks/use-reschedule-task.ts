"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { TaskWithLabels } from "@/lib/task-types";
import {
  invalidateScheduledTaskQueries,
  getClientSchedulingParams,
} from "@/lib/scheduling/client";
import { offlineJsonMutate, throwIfNotOk } from "@/lib/api/offline-mutate";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";
import type { RescheduleTaskInput } from "@/lib/validations/scheduling";
import { projectTasksQueryKey } from "@/hooks/use-tasks";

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

export function useRescheduleTask(
  workspaceId: string | null,
  projectId?: string | null,
) {
  const queryClient = useQueryClient();
  const { asOf, tzOffset } = getClientSchedulingParams();

  const mutation = useMutation({
    mutationFn: rescheduleTaskRequest,
    onMutate: async (input) => {
      if (!projectId) return;
      const key = projectTasksQueryKey(projectId, false);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(key);
      if (previous) {
        const next = previous.map((task) =>
          task.id === input.taskId
            ? {
                ...task,
                dueDate: new Date(`${input.dateKey}T12:00:00.000Z`),
              }
            : task,
        );
        queryClient.setQueryData(key, next);
      }
      return { previous, key };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous && context.key) {
        queryClient.setQueryData(context.key, context.previous);
      }
    },
    onSuccess: (task) => {
      if (projectId) {
        queryClient.setQueryData<TaskWithLabels[]>(
          projectTasksQueryKey(projectId, false),
          (current) =>
            current?.map((item) => (item.id === task.id ? task : item)),
        );
        queryClient.setQueryData<TaskWithLabels[]>(
          projectTasksQueryKey(projectId, true),
          (current) =>
            current?.map((item) => (item.id === task.id ? task : item)),
        );
      }
      if (workspaceId) {
        invalidateScheduledTaskQueries(queryClient, workspaceId);
      }
      void queryClient.invalidateQueries({ queryKey: ["tasks", "filtered"] });
    },
  });

  return {
    rescheduleTask: (input: Omit<RescheduleTaskInput, "tzOffset">) =>
      mutation.mutateAsync({ ...input, tzOffset }),
    tzOffset,
    asOf,
  };
}
