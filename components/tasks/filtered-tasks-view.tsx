"use client";

import { useState } from "react";
import { toast } from "sonner";
import { SelectableTaskRow } from "@/components/tasks/selectable-task-row";
import { VirtualizedTaskList } from "@/components/tasks/virtualized-task-list";
import { TaskSelectionBar } from "@/components/tasks/task-selection-bar";
import { TaskListToolbar } from "@/components/tasks/task-list";
import { TaskListControls } from "@/components/tasks/task-list-controls";
import { Button } from "@/components/ui/button";
import {
  ExpressiveEmptyState,
  type ExpressiveEmptyVariant,
} from "@/components/empty-states/expressive-empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useFilteredTasks,
  useTaskListControls,
} from "@/hooks/use-filtered-tasks";
import { useTaskSelection } from "@/hooks/use-task-selection";
import type { TaskQueryOptions } from "@/hooks/use-task-query";
import { useWorkspaces } from "@/hooks/use-workspaces";
import type { ListTasksQuery } from "@/lib/validations/task";

export function FilteredTasksView({
  title,
  description,
  baseQuery,
  fixedOptions,
  emptyVariant = "no-filter-matches",
}: {
  title: string;
  description?: string;
  baseQuery: Omit<ListTasksQuery, "workspaceId">;
  fixedOptions?: TaskQueryOptions;
  emptyVariant?: ExpressiveEmptyVariant;
}) {
  const { activeWorkspaceId } = useWorkspaces();
  const [showCompleted, setShowCompleted] = useState(
    baseQuery.includeCompleted ?? false,
  );
  const controls = useTaskListControls(fixedOptions);
  const mergedOptions: TaskQueryOptions = {
    ...fixedOptions,
    ...controls.options,
  };

  const {
    tasks,
    isLoading,
    completeTask,
    updateTask,
    bulkCompleteTasks,
    bulkDeleteTasks,
    isBulkPending,
  } = useFilteredTasks(
    activeWorkspaceId,
    { ...baseQuery, includeCompleted: showCompleted },
    mergedOptions,
  );

  const selectableTasks = tasks.filter((task) => !task.isCompleted);
  const selection = useTaskSelection({
    orderedIds: tasks.map((task) => task.id),
    isSelectable: (id) => {
      const task = tasks.find((item) => item.id === id);
      return task ? !task.isCompleted : false;
    },
  });

  const completedCount = tasks.filter((task) => task.isCompleted).length;

  async function handleBulkComplete() {
    const ids = [...selection.selectedIds];
    if (ids.length === 0) return;
    try {
      await bulkCompleteTasks(ids);
      selection.clearSelection();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to complete tasks");
    }
  }

  async function handleBulkDelete() {
    const ids = [...selection.selectedIds];
    if (ids.length === 0) return;
    try {
      await bulkDeleteTasks(ids);
      selection.clearSelection();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete tasks");
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <header className="mb-6">
        <h1 className="font-display text-h1 text-ink">{title}</h1>
        {description ? (
          <p className="text-small text-ink-muted">{description}</p>
        ) : null}
      </header>

      <div className="mb-4 space-y-3">
        <TaskListControls
          priorities={controls.priorities}
          onPrioritiesChange={controls.setPriorities}
          sortBy={controls.sortBy ?? "position"}
          onSortByChange={controls.setSortBy}
          sortOrder={controls.sortOrder ?? "asc"}
          onSortOrderChange={controls.setSortOrder}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TaskListToolbar
            showCompleted={showCompleted}
            onShowCompletedChange={setShowCompleted}
            completedCount={completedCount}
          />
          {selectableTasks.length > 1 && !selection.selectionActive ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-caption"
              onClick={selection.selectAll}
            >
              Select all
            </Button>
          ) : null}
        </div>
        {selectableTasks.length > 0 ? (
          <p className="text-caption text-ink-muted">
            {selection.selectionActive
              ? "Click rows to toggle · Esc to clear"
              : "⌘/Ctrl-click or Shift-click to select multiple tasks"}
          </p>
        ) : null}
        <TaskSelectionBar
          selectedCount={selection.selectedCount}
          totalSelectable={selectableTasks.length}
          onSelectAll={selection.selectAll}
          onClear={selection.clearSelection}
          onComplete={() => void handleBulkComplete()}
          onDelete={() => void handleBulkDelete()}
          isBusy={isBulkPending}
        />
      </div>

      {tasks.length === 0 ? (
        <ExpressiveEmptyState variant={emptyVariant} />
      ) : (
        <VirtualizedTaskList
          tasks={tasks}
          renderRow={(task) => (
            <SelectableTaskRow
              task={task}
              selection={selection}
              onComplete={(id, isCompleted) =>
                completeTask({ id, input: { isCompleted } })
              }
              onTitleChange={(id, nextTitle) =>
                updateTask({ id, input: { title: nextTitle } })
              }
            />
          )}
        />
      )}
    </div>
  );
}
