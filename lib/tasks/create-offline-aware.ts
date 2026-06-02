import type { QueryClient } from "@tanstack/react-query";
import type { Label } from "@/lib/db";
import type { TaskWithLabels } from "@/lib/task-types";
import { createOptimisticId, isOfflineQueuedError } from "@/lib/offline/mutation-queue";
import { applyCreatedTaskToCache } from "@/lib/tasks/cache";
import { createTaskRequest } from "@/lib/tasks/api-client";
import { buildOptimisticTask } from "@/lib/tasks/optimistic-task";
import type { CreateTaskInput } from "@/lib/validations/task";

export type CreateTaskResult = {
  task: TaskWithLabels;
  queued: boolean;
};

function applyToCaches(queryClient: QueryClient, task: TaskWithLabels) {
  applyCreatedTaskToCache(queryClient, task);
}

/** Creates a task online, or queues + applies an optimistic task when offline. */
export async function createTaskWithOfflineSupport(
  queryClient: QueryClient,
  input: CreateTaskInput,
  labels: Label[] = [],
): Promise<CreateTaskResult> {
  const clientId = createOptimisticId();
  try {
    const task = await createTaskRequest(input, { clientId });
    applyToCaches(queryClient, task);
    return { task, queued: false };
  } catch (error) {
    if (!isOfflineQueuedError(error)) throw error;
    const task = buildOptimisticTask(input, { labels, id: clientId });
    applyToCaches(queryClient, task);
    return { task, queued: true };
  }
}
