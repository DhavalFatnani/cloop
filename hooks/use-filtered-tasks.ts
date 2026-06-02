"use client";

import { useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type { TaskWithLabels } from "@/lib/task-types";
import { applyCompleteToTaskList, applyReorderToTaskList } from "@/lib/tasks/cache";
import { evaluateTaskCompletionCelebration } from "@/lib/celebrate";
import { getCelebrationOptions } from "@/lib/celebrate/preferences";
import {
  registerBulkCompleteUndo,
  registerBulkDeleteUndo,
  registerCompleteInputUndo,
  registerReorderUndo,
  registerTitleUndo,
} from "@/lib/undo/register-task-undo";
import type {
  CompleteTaskInput,
  ListTasksQuery,
  ReorderTasksInput,
  UpdateTaskInput,
} from "@/lib/validations/task";
import {
  appendTaskQueryOptions,
  type TaskQueryOptions,
} from "@/hooks/use-task-query";
import {
  completeTaskRequest,
  deleteTaskRequest,
  reorderTasksRequest,
  updateTaskRequest,
} from "@/lib/tasks/api-client";
import { inboxTasksQueryKey } from "@/hooks/use-tasks";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";

/** Skip optimistic rollback when the failure is just an offline-queued mutation. */
function rollbackUnlessQueued(
  error: unknown,
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  previous: TaskWithLabels[] | undefined,
) {
  if (isOfflineQueuedError(error)) return;
  if (previous) {
    queryClient.setQueryData(queryKey, previous);
  }
}

export function filteredTasksQueryKey(
  workspaceId: string | null,
  base: Omit<ListTasksQuery, "workspaceId">,
  options?: TaskQueryOptions,
) {
  // Structured keys: TanStack hashes objects deterministically (stable key
  // order), so we avoid re-stringifying on every render.
  return ["tasks", "filtered", { ...base, workspaceId }, options ?? {}] as const;
}

async function fetchFilteredTasks(
  workspaceId: string,
  base: Omit<ListTasksQuery, "workspaceId">,
  options?: TaskQueryOptions,
): Promise<TaskWithLabels[]> {
  const params = appendTaskQueryOptions(
    new URLSearchParams({
      workspaceId,
      includeCompleted: String(base.includeCompleted ?? false),
      ...(base.inbox ? { inbox: "true" } : {}),
      ...(base.projectId ? { projectId: base.projectId } : {}),
      ...(base.sectionId ? { sectionId: base.sectionId } : {}),
      ...(base.parentTaskId ? { parentTaskId: base.parentTaskId } : {}),
      ...(base.savedFilterId ? { savedFilterId: base.savedFilterId } : {}),
    }),
    options,
  );

  const response = await fetch(`/api/tasks?${params}`);
  if (!response.ok) throw new Error("Failed to load tasks");
  const data = (await response.json()) as { tasks: TaskWithLabels[] };
  return data.tasks;
}

function setFilteredTaskList(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  workspaceId: string | null,
  base: Omit<ListTasksQuery, "workspaceId">,
  includeCompleted: boolean,
  next: TaskWithLabels[],
) {
  queryClient.setQueryData(queryKey, next);
  if (base.inbox && workspaceId) {
    queryClient.setQueryData(
      inboxTasksQueryKey(workspaceId, includeCompleted),
      next,
    );
  }
}

export function useFilteredTasks(
  workspaceId: string | null,
  base: Omit<ListTasksQuery, "workspaceId">,
  options?: TaskQueryOptions,
) {
  const queryClient = useQueryClient();
  const queryKey = filteredTasksQueryKey(workspaceId, base, options);
  const includeCompleted = base.includeCompleted ?? false;

  const query = useQuery({
    queryKey,
    queryFn: () => fetchFilteredTasks(workspaceId!, base, options),
    enabled: !!workspaceId,
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: CompleteTaskInput }) =>
      completeTaskRequest(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(queryKey);
      const existing = previous?.find((item) => item.id === id);
      if (previous) {
        const next = applyCompleteToTaskList(
          previous,
          id,
          input.isCompleted,
          includeCompleted,
        );
        queryClient.setQueryData(queryKey, next);
        if (base.inbox && workspaceId) {
          queryClient.setQueryData(
            inboxTasksQueryKey(workspaceId, includeCompleted),
            next,
          );
        }
      }
      return { previous, existing, input };
    },
    onError: (error, _input, context) => {
      rollbackUnlessQueued(error, queryClient, queryKey, context?.previous);
    },
    onSuccess: (task, vars, context) => {
      if (context?.existing && context.input) {
        registerCompleteInputUndo(
          queryClient,
          context.existing,
          context.input,
        );
      }
      if (vars.input.isCompleted) {
        evaluateTaskCompletionCelebration(
          queryClient,
          task,
          true,
          getCelebrationOptions(queryClient),
        );
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      updateTaskRequest(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(queryKey);
      const existing = previous?.find((item) => item.id === id);
      if (previous) {
        queryClient.setQueryData(
          queryKey,
          previous.map((item) =>
            item.id === id
              ? { ...item, ...input, title: input.title ?? item.title }
              : item,
          ),
        );
      }
      return { previous, existing, input };
    },
    onError: (error, _vars, context) => {
      rollbackUnlessQueued(error, queryClient, queryKey, context?.previous);
    },
    onSuccess: (task, _vars, context) => {
      queryClient.setQueryData(queryKey, (current: TaskWithLabels[] | undefined) =>
        current?.map((item) => (item.id === task.id ? task : item)),
      );
      if (context?.existing && context.input?.title) {
        registerTitleUndo(queryClient, task.id, context.existing.title);
      }
    },
  });

  const reorderMutation = useMutation({
    mutationFn: reorderTasksRequest,
    onMutate: async (input: ReorderTasksInput) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(queryKey);
      const previousItems = previous?.map((task, index) => ({
        id: task.id,
        position: index,
        sectionId: task.sectionId,
      }));
      if (previous) {
        const next = applyReorderToTaskList(previous, input.items);
        queryClient.setQueryData(queryKey, next);
        if (base.inbox && workspaceId) {
          queryClient.setQueryData(
            inboxTasksQueryKey(workspaceId, includeCompleted),
            next,
          );
        }
      }
      return { previous, previousItems, workspaceId: input.workspaceId };
    },
    onError: (error, _input, context) => {
      rollbackUnlessQueued(error, queryClient, queryKey, context?.previous);
    },
    onSuccess: (tasks, _input, context) => {
      queryClient.setQueryData(queryKey, tasks);
      if (base.inbox && workspaceId) {
        queryClient.setQueryData(
          inboxTasksQueryKey(workspaceId, includeCompleted),
          tasks,
        );
      }
      if (context?.previousItems && context.workspaceId) {
        registerReorderUndo(
          queryClient,
          context.workspaceId,
          context.previousItems,
        );
      }
    },
  });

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
        setFilteredTaskList(
          queryClient,
          queryKey,
          workspaceId,
          base,
          includeCompleted,
          next,
        );
      }
      return { previous, existing };
    },
    onError: (error, _ids, context) => {
      rollbackUnlessQueued(error, queryClient, queryKey, context?.previous);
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
        setFilteredTaskList(
          queryClient,
          queryKey,
          workspaceId,
          base,
          includeCompleted,
          next,
        );
      }
      return { previous, existing };
    },
    onError: (error, _ids, context) => {
      rollbackUnlessQueued(error, queryClient, queryKey, context?.previous);
    },
    onSuccess: (_void, _ids, context) => {
      if (context?.existing?.length) {
        registerBulkDeleteUndo(queryClient, context.existing);
      }
    },
  });

  return {
    tasks: query.data ?? [],
    isLoading: query.isLoading,
    completeTask: completeMutation.mutateAsync,
    updateTask: updateMutation.mutateAsync,
    reorderTasks: reorderMutation.mutate,
    bulkCompleteTasks: bulkCompleteMutation.mutateAsync,
    bulkDeleteTasks: bulkDeleteMutation.mutateAsync,
    isBulkPending:
      bulkCompleteMutation.isPending || bulkDeleteMutation.isPending,
  };
}

export function useTaskListControls(initial?: TaskQueryOptions) {
  const [priorities, setPriorities] = useState<number[]>(
    initial?.priorities ?? [],
  );
  const [sortBy, setSortBy] = useState<TaskQueryOptions["sortBy"]>(
    initial?.sortBy ?? "position",
  );
  const [sortOrder, setSortOrder] = useState<TaskQueryOptions["sortOrder"]>(
    initial?.sortOrder ?? "asc",
  );

  const options: TaskQueryOptions = {
    priorities: priorities.length > 0 ? priorities : undefined,
    sortBy,
    sortOrder,
  };

  return {
    priorities,
    setPriorities,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    options,
  };
}
