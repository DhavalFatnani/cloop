"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type { Label } from "@/lib/db";
import type { TaskWithLabels } from "@/lib/task-types";
import { invalidateScheduledTaskQueries } from "@/lib/scheduling/client";
import {
  applyCompleteToTaskList,
  applyCreatedTaskToCache as applyCreatedTaskToCaches,
  applyReorderToTaskList,
  appendTaskToAllListCaches,
  patchTaskInAllListCaches,
  patchTaskInList,
  removeTaskFromList,
  replaceOptimisticTaskInAllListCaches,
} from "@/lib/tasks/cache";
import {
  completeTaskRequest,
  createTaskRequest,
  deleteTaskRequest,
  fetchInboxTasks,
  fetchProjectTasks,
  fetchSubtasks,
  fetchTask,
  reorderTasksRequest,
  updateTaskRequest,
} from "@/lib/tasks/api-client";
import { evaluateTaskCompletionCelebration } from "@/lib/celebrate";
import { getCelebrationOptions } from "@/lib/celebrate/preferences";
import { playSound } from "@/lib/sounds/sound-engine";
import { isOfflineQueuedError, createOptimisticId } from "@/lib/offline/mutation-queue";
import { shouldFetchOnlineResource } from "@/lib/offline/browser-network";
import { buildOptimisticTask } from "@/lib/tasks/optimistic-task";
import { useBulkTaskListMutations } from "@/hooks/use-bulk-task-list-mutations";
import {
  registerCompleteInputUndo,
  registerCreateUndo,
  registerDeleteUndo,
  registerReorderUndo,
  registerTitleUndo,
  registerUpdateUndo,
} from "@/lib/undo/register-task-undo";
import type {
  CompleteTaskInput,
  CreateTaskInput,
  UpdateTaskInput,
} from "@/lib/validations/task";

import {
  inboxTasksQueryKey,
  projectTasksQueryKey,
  subtasksQueryKey,
  taskQueryKey,
} from "@/lib/tasks/query-keys";

type CreateTaskVariables = CreateTaskInput & { clientId: string };

function maybeCelebrateTaskCompletion(
  queryClient: QueryClient,
  task: TaskWithLabels,
  input: CompleteTaskInput | undefined,
) {
  if (!input?.isCompleted) return;
  const options = getCelebrationOptions(queryClient);
  if (options.playSound) {
    playSound("complete", true);
  }
  evaluateTaskCompletionCelebration(queryClient, task, true, options);
}

export {
  inboxTasksQueryKey,
  projectTasksQueryKey,
  subtasksQueryKey,
  taskQueryKey,
} from "@/lib/tasks/query-keys";

function patchCachesForTask(
  queryClient: QueryClient,
  task: TaskWithLabels,
  _includeCompleted: boolean,
) {
  patchTaskInAllListCaches(queryClient, task);
}

function invalidateRelated(
  queryClient: QueryClient,
  task: TaskWithLabels,
  includeCompleted: boolean,
) {
  void queryClient.invalidateQueries({
    queryKey: inboxTasksQueryKey(task.workspaceId, includeCompleted),
  });
  void queryClient.invalidateQueries({ queryKey: ["tasks", "filtered"] });
  invalidateScheduledTaskQueries(queryClient, task.workspaceId);
  if (task.projectId) {
    void queryClient.invalidateQueries({
      queryKey: projectTasksQueryKey(task.projectId, false),
    });
    void queryClient.invalidateQueries({
      queryKey: projectTasksQueryKey(task.projectId, true),
    });
  }
  if (task.parentTaskId) {
    void queryClient.invalidateQueries({
      queryKey: subtasksQueryKey(task.parentTaskId),
    });
  }
  queryClient.setQueryData(taskQueryKey(task.id), task);
}

export { applyReorderToTaskList } from "@/lib/tasks/cache";

export function useInboxTasks(
  workspaceId: string | null,
  includeCompleted = false,
) {
  const queryClient = useQueryClient();
  const listKey = inboxTasksQueryKey(workspaceId, includeCompleted);

  const query = useQuery({
    queryKey: listKey,
    queryFn: () => fetchInboxTasks(workspaceId!, includeCompleted),
    enabled: !!workspaceId,
  });

  const createMutation = useMutation({
    mutationFn: ({ clientId, ...input }: CreateTaskVariables) =>
      createTaskRequest(input, { clientId }),
    onMutate: async ({ clientId, ...input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const optimistic = buildOptimisticTask(input, {
        id: clientId,
        position: previous?.length ?? 0,
      });
      appendTaskToAllListCaches(queryClient, optimistic);
      return { previous, optimisticId: clientId };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (task, _input, context) => {
      replaceOptimisticTaskInAllListCaches(
        queryClient,
        context?.optimisticId,
        task,
      );
      registerCreateUndo(queryClient, task);
      invalidateRelated(queryClient, task, includeCompleted);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      updateTaskRequest(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const existing = previous?.find((item) => item.id === id);
      if (previous && existing) {
        queryClient.setQueryData(
          listKey,
          previous.map((item) =>
            item.id === id
              ? {
                  ...item,
                  ...input,
                  title: input.title ?? item.title,
                  updatedAt: new Date(),
                }
              : item,
          ),
        );
      }
      return { previous, existing, input };
    },
    onError: (error, _vars, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (task, _vars, context) => {
      patchCachesForTask(queryClient, task, includeCompleted);
      if (context?.existing && context.input) {
        const prevInput = pickUpdateUndo(context.existing, context.input);
        if (Object.keys(prevInput).length > 0) {
          if (prevInput.title !== undefined) {
            registerTitleUndo(queryClient, task.id, context.existing.title);
          } else {
            registerUpdateUndo(queryClient, task.id, prevInput);
          }
        }
      }
      invalidateRelated(queryClient, task, includeCompleted);
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: CompleteTaskInput }) =>
      completeTaskRequest(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const existing = previous?.find((item) => item.id === id);
      if (previous) {
        queryClient.setQueryData(
          listKey,
          applyCompleteToTaskList(previous, id, input.isCompleted, includeCompleted),
        );
      }
      void queryClient.invalidateQueries({ queryKey: ["tasks", "filtered"] });
      return { previous, existing, input };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (task, _vars, context) => {
      if (context?.existing && context.input) {
        registerCompleteInputUndo(queryClient, context.existing, context.input);
      }
      maybeCelebrateTaskCompletion(queryClient, task, context?.input);
      invalidateRelated(queryClient, task, includeCompleted);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTaskRequest,
    onMutate: async (taskId) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const existing = previous?.find((item) => item.id === taskId);
      if (previous) {
        queryClient.setQueryData(listKey, removeTaskFromList(previous, taskId));
      }
      return { previous, existing };
    },
    onError: (error, _id, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (_data, _taskId, context) => {
      if (context?.existing) {
        registerDeleteUndo(queryClient, context.existing);
      }
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: reorderTasksRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const previousItems = previous?.map((task, index) => ({
        id: task.id,
        position: index,
        sectionId: task.sectionId,
      }));
      if (previous) {
        queryClient.setQueryData(
          listKey,
          applyReorderToTaskList(previous, input.items),
        );
      }
      void queryClient.invalidateQueries({ queryKey: ["tasks", "filtered"] });
      return { previous, previousItems, workspaceId: input.workspaceId };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (tasks, _input, context) => {
      queryClient.setQueryData(listKey, tasks);
      if (context?.previousItems && context.workspaceId) {
        registerReorderUndo(
          queryClient,
          context.workspaceId,
          context.previousItems,
        );
      }
    },
  });

  return {
    tasks: query.data ?? [],
    isLoading: query.isLoading,
    createTask: (input: CreateTaskInput) =>
      createMutation.mutateAsync({
        ...input,
        clientId: createOptimisticId(),
      }),
    updateTask: updateMutation.mutateAsync,
    completeTask: completeMutation.mutateAsync,
    deleteTask: deleteMutation.mutateAsync,
    reorderTasks: reorderMutation.mutate,
  };
}

export function useProjectTasks(
  workspaceId: string | null,
  projectId: string | null,
  includeCompleted = false,
) {
  const queryClient = useQueryClient();
  const listKey = projectTasksQueryKey(projectId, includeCompleted);

  const query = useQuery({
    queryKey: listKey,
    queryFn: () =>
      fetchProjectTasks(workspaceId!, projectId!, includeCompleted),
    enabled:
      !!workspaceId &&
      !!projectId &&
      shouldFetchOnlineResource(projectId),
    initialData:
      projectId && !shouldFetchOnlineResource(projectId) ? [] : undefined,
  });

  const createMutation = useMutation({
    mutationFn: ({ clientId, ...input }: CreateTaskVariables) =>
      createTaskRequest(input, { clientId }),
    onMutate: async ({ clientId, ...input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const optimistic = buildOptimisticTask(input, {
        id: clientId,
        position: previous?.length ?? 0,
      });
      appendTaskToAllListCaches(queryClient, optimistic);
      return { previous, optimisticId: clientId };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (task, _input, context) => {
      replaceOptimisticTaskInAllListCaches(
        queryClient,
        context?.optimisticId,
        task,
      );
      registerCreateUndo(queryClient, task);
      invalidateRelated(queryClient, task, includeCompleted);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      updateTaskRequest(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const existing = previous?.find((item) => item.id === id);
      if (previous) {
        queryClient.setQueryData(
          listKey,
          previous.map((item) =>
            item.id === id ? { ...item, ...input, title: input.title ?? item.title } : item,
          ),
        );
      }
      return { previous, existing, input };
    },
    onError: (error, _v, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) queryClient.setQueryData(listKey, context.previous);
    },
    onSuccess: (task, _v, context) => {
      patchCachesForTask(queryClient, task, includeCompleted);
      if (context?.existing && context.input?.title) {
        registerTitleUndo(queryClient, task.id, context.existing.title);
      }
      invalidateRelated(queryClient, task, includeCompleted);
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: CompleteTaskInput }) =>
      completeTaskRequest(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const existing = previous?.find((item) => item.id === id);
      if (previous) {
        queryClient.setQueryData(
          listKey,
          applyCompleteToTaskList(previous, id, input.isCompleted, includeCompleted),
        );
      }
      return { previous, existing, input };
    },
    onError: (error, _v, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) queryClient.setQueryData(listKey, context.previous);
    },
    onSuccess: (task, _v, context) => {
      if (context?.existing && context.input) {
        registerCompleteInputUndo(queryClient, context.existing, context.input);
      }
      maybeCelebrateTaskCompletion(queryClient, task, context?.input);
      invalidateRelated(queryClient, task, includeCompleted);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTaskRequest,
    onMutate: async (taskId) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const existing = previous?.find((item) => item.id === taskId);
      if (previous) {
        queryClient.setQueryData(listKey, removeTaskFromList(previous, taskId));
      }
      return { previous, existing };
    },
    onError: (error, _id, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) queryClient.setQueryData(listKey, context.previous);
    },
    onSuccess: (_d, _id, context) => {
      if (context?.existing) registerDeleteUndo(queryClient, context.existing);
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: reorderTasksRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const previousItems = previous?.map((task, index) => ({
        id: task.id,
        position: index,
        sectionId: task.sectionId,
      }));
      if (previous) {
        queryClient.setQueryData(
          listKey,
          applyReorderToTaskList(previous, input.items),
        );
      }
      return { previous, previousItems, workspaceId: input.workspaceId };
    },
    onError: (error, _i, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) queryClient.setQueryData(listKey, context.previous);
    },
    onSuccess: (tasks, _i, context) => {
      queryClient.setQueryData(listKey, tasks);
      if (context?.previousItems && context.workspaceId) {
        registerReorderUndo(queryClient, context.workspaceId, context.previousItems);
      }
    },
  });

  const bulk = useBulkTaskListMutations({
    queryKey: listKey,
    includeCompleted,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  return {
    tasks: query.data ?? [],
    isLoading: query.isLoading,
    createTask: (input: CreateTaskInput) =>
      createMutation.mutateAsync({
        ...input,
        clientId: createOptimisticId(),
      }),
    updateTask: updateMutation.mutateAsync,
    completeTask: completeMutation.mutateAsync,
    deleteTask: deleteMutation.mutateAsync,
    reorderTasks: reorderMutation.mutate,
    bulkCompleteTasks: bulk.bulkCompleteTasks,
    bulkDeleteTasks: bulk.bulkDeleteTasks,
    isBulkPending: bulk.isBulkPending,
  };
}

export function useSubtasks(
  workspaceId: string | null,
  parentTaskId: string | null,
) {
  const queryClient = useQueryClient();
  const listKey = subtasksQueryKey(parentTaskId);

  const query = useQuery({
    queryKey: listKey,
    queryFn: () => fetchSubtasks(workspaceId!, parentTaskId!),
    enabled: !!workspaceId && !!parentTaskId,
  });

  const createMutation = useMutation({
    mutationFn: ({ clientId, ...input }: CreateTaskVariables) =>
      createTaskRequest(input, { clientId }),
    onMutate: async ({ clientId, ...input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const optimistic = buildOptimisticTask(input, {
        id: clientId,
        position: previous?.length ?? 0,
      });
      appendTaskToAllListCaches(queryClient, optimistic);
      return { previous, optimisticId: clientId };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (task, _input, context) => {
      replaceOptimisticTaskInAllListCaches(
        queryClient,
        context?.optimisticId,
        task,
      );
      registerCreateUndo(queryClient, task);
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: CompleteTaskInput }) =>
      completeTaskRequest(id, input),
    onMutate: async ({ id, input }) => {
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const existing = previous?.find((item) => item.id === id);
      if (previous) {
        queryClient.setQueryData(
          listKey,
          applyCompleteToTaskList(previous, id, input.isCompleted, true),
        );
      }
      return { existing, input };
    },
    onSuccess: (task, _v, context) => {
      queryClient.setQueryData<TaskWithLabels[]>(listKey, (current) =>
        patchTaskInList(current, task),
      );
      if (context?.existing && context.input) {
        registerCompleteInputUndo(queryClient, context.existing, context.input);
      }
      maybeCelebrateTaskCompletion(queryClient, task, context?.input);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      updateTaskRequest(id, input),
    onMutate: async ({ id, input }) => {
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const existing = previous?.find((item) => item.id === id);
      if (previous) {
        queryClient.setQueryData(
          listKey,
          previous.map((item) =>
            item.id === id ? { ...item, ...input, title: input.title ?? item.title } : item,
          ),
        );
      }
      return { existing, input };
    },
    onSuccess: (task, _v, context) => {
      queryClient.setQueryData<TaskWithLabels[]>(listKey, (current) =>
        patchTaskInList(current, task),
      );
      if (context?.existing && context.input?.title) {
        registerTitleUndo(queryClient, task.id, context.existing.title);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTaskRequest,
    onMutate: async (taskId) => {
      const previous = queryClient.getQueryData<TaskWithLabels[]>(listKey);
      const existing = previous?.find((item) => item.id === taskId);
      if (previous) {
        queryClient.setQueryData(listKey, removeTaskFromList(previous, taskId));
      }
      return { existing };
    },
    onSuccess: (_d, _id, context) => {
      if (context?.existing) registerDeleteUndo(queryClient, context.existing);
    },
  });

  return {
    subtasks: query.data ?? [],
    isLoading: query.isLoading,
    createSubtask: (input: CreateTaskInput) =>
      createMutation.mutateAsync({
        ...input,
        clientId: createOptimisticId(),
      }),
    updateSubtask: updateMutation.mutateAsync,
    completeSubtask: completeMutation.mutateAsync,
    deleteSubtask: deleteMutation.mutateAsync,
  };
}

export function useTask(taskId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: taskQueryKey(taskId),
    queryFn: () => fetchTask(taskId!),
    enabled: !!taskId,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      updateTaskRequest(id, input),
    onSuccess: (task) => {
      queryClient.setQueryData(taskQueryKey(task.id), task);
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTaskRequest,
    onMutate: async () => {
      const existing = queryClient.getQueryData<TaskWithLabels>(
        taskQueryKey(taskId),
      );
      return { existing };
    },
    onSuccess: (_d, id, context) => {
      queryClient.removeQueries({ queryKey: taskQueryKey(id) });
      if (context?.existing) registerDeleteUndo(queryClient, context.existing);
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: CompleteTaskInput }) =>
      completeTaskRequest(id, input),
    onMutate: async (vars) => {
      const existing = queryClient.getQueryData<TaskWithLabels>(
        taskQueryKey(taskId),
      );
      return { existing, input: vars.input };
    },
    onSuccess: (task, vars, context) => {
      queryClient.setQueryData(taskQueryKey(task.id), task);
      if (context?.existing) {
        registerCompleteInputUndo(queryClient, context.existing, vars.input);
      }
      maybeCelebrateTaskCompletion(queryClient, task, vars.input);
      applyCreatedTaskToCache(queryClient, task);
      invalidateScheduledTaskQueries(queryClient, task.workspaceId);
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  return {
    task: query.data,
    isLoading: query.isLoading,
    updateTask: updateMutation.mutateAsync,
    completeTask: completeMutation.mutateAsync,
    deleteTask: deleteMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
  };
}

function pickUpdateUndo(
  existing: TaskWithLabels,
  input: UpdateTaskInput,
): UpdateTaskInput {
  const prev: UpdateTaskInput = {};
  if (input.title !== undefined) prev.title = existing.title;
  if (input.description !== undefined) prev.description = existing.description;
  if (input.dueDate !== undefined) {
    prev.dueDate = existing.dueDate
      ? new Date(existing.dueDate).toISOString()
      : null;
  }
  if (input.dueHasTime !== undefined) prev.dueHasTime = existing.dueHasTime;
  if (input.deadline !== undefined) prev.deadline = existing.deadline;
  if (input.priority !== undefined) prev.priority = existing.priority;
  if (input.projectId !== undefined) prev.projectId = existing.projectId;
  if (input.sectionId !== undefined) prev.sectionId = existing.sectionId;
  return prev;
}

export type { Label };

export {
  createTaskRequest,
  updateTaskRequest,
  completeTaskRequest,
  reorderTasksRequest,
} from "@/lib/tasks/api-client";

export function applyCreatedTaskToCache(
  queryClient: QueryClient,
  task: TaskWithLabels,
) {
  applyCreatedTaskToCaches(
    queryClient,
    task,
    inboxTasksQueryKey,
    projectTasksQueryKey,
    taskQueryKey,
  );
}
