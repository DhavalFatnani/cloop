import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  completeTaskRequest,
  createTaskRequest,
  deleteTaskRequest,
  reorderTasksRequest,
  taskToCreateInput,
  updateTaskRequest,
} from "@/lib/tasks/api-client";
import type { TaskWithLabels } from "@/lib/task-types";
import type {
  CompleteTaskInput,
  ReorderTasksInput,
  UpdateTaskInput,
} from "@/lib/validations/task";
import { useUndoStore } from "@/stores/undo-store";

function invalidateTasks(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["tasks"] });
}

export function showUndoToast(label: string, undo: () => Promise<void>) {
  const id = useUndoStore.getState().push({ label, undo });
  toast(label, {
    action: {
      label: "Undo",
      onClick: () => {
        void useUndoStore.getState().undo(id);
      },
    },
  });
}

export function registerCompleteUndo(
  queryClient: QueryClient,
  task: TaskWithLabels,
  previousCompleted: boolean,
) {
  const label = previousCompleted ? "Task marked incomplete" : "Task completed";
  showUndoToast(label, async () => {
    await completeTaskRequest(task.id, {
      isCompleted: previousCompleted,
    });
    invalidateTasks(queryClient);
  });
}

export function registerDeleteUndo(
  queryClient: QueryClient,
  task: TaskWithLabels,
) {
  showUndoToast("Task deleted", async () => {
    await createTaskRequest(taskToCreateInput(task));
    invalidateTasks(queryClient);
  });
}

export function registerCreateUndo(
  queryClient: QueryClient,
  task: TaskWithLabels,
) {
  showUndoToast(`Added "${task.title}"`, async () => {
    await deleteTaskRequest(task.id);
    invalidateTasks(queryClient);
  });
}

export function registerUpdateUndo(
  queryClient: QueryClient,
  taskId: string,
  previous: UpdateTaskInput,
  label = "Task updated",
) {
  showUndoToast(label, async () => {
    await updateTaskRequest(taskId, previous);
    invalidateTasks(queryClient);
  });
}

export function registerTitleUndo(
  queryClient: QueryClient,
  taskId: string,
  previousTitle: string,
) {
  registerUpdateUndo(queryClient, taskId, { title: previousTitle }, "Title updated");
}

export function registerReorderUndo(
  queryClient: QueryClient,
  workspaceId: string,
  previousItems: ReorderTasksInput["items"],
) {
  showUndoToast("Tasks reordered", async () => {
    await reorderTasksRequest({ workspaceId, items: previousItems });
    invalidateTasks(queryClient);
  });
}

export function registerCompleteInputUndo(
  queryClient: QueryClient,
  task: TaskWithLabels,
  input: CompleteTaskInput,
) {
  registerCompleteUndo(queryClient, task, !input.isCompleted);
}

export function registerBulkCompleteUndo(
  queryClient: QueryClient,
  tasks: TaskWithLabels[],
) {
  if (tasks.length === 0) return;
  const label =
    tasks.length === 1
      ? "Task completed"
      : `${tasks.length} tasks completed`;
  showUndoToast(label, async () => {
    await Promise.all(
      tasks.map((task) =>
        completeTaskRequest(task.id, { isCompleted: false }),
      ),
    );
    invalidateTasks(queryClient);
  });
}

export function registerBulkDeleteUndo(
  queryClient: QueryClient,
  tasks: TaskWithLabels[],
) {
  if (tasks.length === 0) return;
  const label =
    tasks.length === 1 ? "Task deleted" : `${tasks.length} tasks deleted`;
  showUndoToast(label, async () => {
    for (const task of tasks) {
      await createTaskRequest(taskToCreateInput(task));
    }
    invalidateTasks(queryClient);
  });
}
