"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { ScheduledDayGroups } from "@/components/tasks/scheduled-day-groups";
import { WhatNowCard } from "@/components/ai/what-now-card";
import { TaskSelectionBar } from "@/components/tasks/task-selection-bar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTaskSelection } from "@/hooks/use-task-selection";
import { useTodayTasks } from "@/hooks/use-scheduled-tasks";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { getClientSchedulingParams } from "@/lib/scheduling/client";
import { addCalendarDays } from "@/lib/scheduling/dates";

export function TodayView() {
  const { activeWorkspace, activeWorkspaceId } = useWorkspaces();
  const { asOf } = getClientSchedulingParams();
  const {
    overdue,
    today,
    completedTodayCount,
    isLoading,
    completeTask,
    updateTask,
    rescheduleTask,
    bulkCompleteTasks,
    bulkDeleteTasks,
    isBulkPending,
  } = useTodayTasks(activeWorkspaceId);

  const allTasks = useMemo(() => [...overdue, ...today], [overdue, today]);
  const selectableTasks = useMemo(
    () => allTasks.filter((task) => !task.isCompleted),
    [allTasks],
  );
  const selectableIds = useMemo(
    () => new Set(selectableTasks.map((task) => task.id)),
    [selectableTasks],
  );
  const orderedIds = useMemo(() => allTasks.map((task) => task.id), [allTasks]);
  const selection = useTaskSelection({
    orderedIds,
    isSelectable: (id) => selectableIds.has(id),
  });

  const groups = useMemo(
    () => [
      { dateKey: "overdue", label: "Overdue", tasks: overdue },
      { dateKey: asOf, label: "Today", tasks: today },
    ],
    [overdue, today, asOf],
  );

  async function handleBulkComplete() {
    const ids = [...selection.selectedIds];
    if (ids.length === 0) return;
    try {
      await bulkCompleteTasks(ids);
      selection.clearSelection();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to complete tasks",
      );
    }
  }

  async function handleBulkDelete() {
    const ids = [...selection.selectedIds];
    if (ids.length === 0) return;
    try {
      await bulkDeleteTasks(ids);
      selection.clearSelection();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete tasks",
      );
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <header className="mb-6">
        <h1 className="font-display text-h1 text-ink">Today</h1>
        <p className="text-small text-ink-muted">
          Overdue and due today in {activeWorkspace?.name ?? "this workspace"}.
          {selection.selectionActive
            ? " Selection mode — drag disabled."
            : " Drag tasks to reschedule."}
        </p>
      </header>

      <WhatNowCard />

      {selectableTasks.length > 0 ? (
        <div className="mb-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-caption text-ink-muted">
              {selection.selectionActive
                ? "Click rows to toggle · Esc to clear"
                : "⌘/Ctrl-click or Shift-click to select multiple tasks"}
            </p>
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
      ) : null}

      {activeWorkspaceId ? (
        <ScheduledDayGroups
          groups={groups}
          workspaceId={activeWorkspaceId}
          completedTodayCount={completedTodayCount}
          selection={selection}
          onComplete={(id, isCompleted) =>
            completeTask({ id, input: { isCompleted } })
          }
          onTitleChange={(id, title) => updateTask({ id, input: { title } })}
          onReschedule={async (input) => {
            let dateKey = input.dateKey;
            if (dateKey === "overdue") {
              dateKey = addCalendarDays(asOf, -1);
            }
            await rescheduleTask({ ...input, dateKey });
          }}
        />
      ) : null}
    </div>
  );
}
