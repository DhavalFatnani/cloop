"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { TaskWithLabels } from "@/lib/task-types";
import { applyCompleteToTaskList } from "@/lib/tasks/cache";
import { evaluateTaskCompletionCelebration } from "@/lib/celebrate";
import { getCelebrationOptions } from "@/lib/celebrate/preferences";
import {
  registerBulkCompleteUndo,
  registerBulkDeleteUndo,
} from "@/lib/undo/register-task-undo";
import {
  completeTaskRequest,
  deleteTaskRequest,
} from "@/lib/tasks/api-client";

type UseBulkTaskListMutationsOptions = {
  queryKey: readonly unknown[];
  includeCompleted?: boolean;
  onSettled?: () => void;
};

export function useBulkTaskListMutations({
  queryKey,
  includeCompleted = false,
  onSettled,
}: UseBulkTaskListMutationsOptions) {
  const queryClient = useQueryClient();

  const bulkCompleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.all(
        ids.map((id) => completeTaskRequest(id, { isCompleted: true })),
      );
      return results;
    },
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(queryKey);
      const existing =
        previous?.filter((item) => ids.includes(item.id) && !item.isCompleted) ??
        [];
      if (previous) {
        let next = previous;
        for (const id of ids) {
          next =
            applyCompleteToTaskList(next, id, true, includeCompleted) ?? next;
        }
        queryClient.setQueryData(queryKey, next);
      }
      return { previous, existing };
    },
    onError: (_error, _ids, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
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
    },
    onSettled,
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => deleteTaskRequest(id)));
    },
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(queryKey);
      const existing =
        previous?.filter((item) => ids.includes(item.id)) ?? [];
      if (previous) {
        const next = previous.filter((item) => !ids.includes(item.id));
        queryClient.setQueryData(queryKey, next);
      }
      return { previous, existing };
    },
    onError: (_error, _ids, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },
    onSuccess: (_void, _ids, context) => {
      if (context?.existing?.length) {
        registerBulkDeleteUndo(queryClient, context.existing);
      }
    },
    onSettled,
  });

  return {
    bulkCompleteTasks: bulkCompleteMutation.mutateAsync,
    bulkDeleteTasks: bulkDeleteMutation.mutateAsync,
    isBulkPending:
      bulkCompleteMutation.isPending || bulkDeleteMutation.isPending,
  };
}
