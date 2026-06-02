"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { notifyMutationError } from "@/lib/offline/mutation-feedback";
import { SelectableTaskRow } from "@/components/tasks/selectable-task-row";
import { VirtualizedTaskList } from "@/components/tasks/virtualized-task-list";
import { TaskSelectionBar } from "@/components/tasks/task-selection-bar";
import { TaskListToolbar } from "@/components/tasks/task-list";
import { TaskListControls } from "@/components/tasks/task-list-controls";
import { Button } from "@/components/ui/button";
import { ExpressiveEmptyState } from "@/components/empty-states/expressive-empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useFilteredTasks,
  useTaskListControls,
} from "@/hooks/use-filtered-tasks";
import { useTaskSelection } from "@/hooks/use-task-selection";
import { useInboxTasks } from "@/hooks/use-tasks";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { useEdgeAutoScroll } from "@/lib/dnd/auto-scroll";
import type { TaskWithLabels } from "@/lib/task-types";

function reorderSelectedBlock(
  items: TaskWithLabels[],
  selectedIds: Set<string>,
  activeId: string,
  overId: string,
): TaskWithLabels[] | null {
  if (selectedIds.has(overId)) return null;

  const selected = items.filter((item) => selectedIds.has(item.id));
  const unselected = items.filter((item) => !selectedIds.has(item.id));

  let insertAt = unselected.findIndex((item) => item.id === overId);
  if (insertAt < 0) return null;

  const oldIndex = items.findIndex((item) => item.id === activeId);
  const newIndex = items.findIndex((item) => item.id === overId);
  if (oldIndex < newIndex) insertAt += 1;

  return [
    ...unselected.slice(0, insertAt),
    ...selected,
    ...unselected.slice(insertAt),
  ];
}

export function InboxView() {
  const { activeWorkspace, activeWorkspaceId } = useWorkspaces();
  const [showCompleted, setShowCompleted] = useState(false);
  const [draft, setDraft] = useState("");
  const controls = useTaskListControls();

  const { tasks, isLoading, completeTask, updateTask, reorderTasks, bulkCompleteTasks, bulkDeleteTasks, isBulkPending } =
    useFilteredTasks(
      activeWorkspaceId,
      { inbox: true, includeCompleted: showCompleted },
      controls.options,
    );

  const { createTask } = useInboxTasks(activeWorkspaceId, showCompleted);

  const sortedTasks = useMemo(() => [...tasks], [tasks]);
  const selectableTasks = useMemo(
    () => sortedTasks.filter((task) => !task.isCompleted),
    [sortedTasks],
  );
  const selectableIds = useMemo(
    () => new Set(selectableTasks.map((task) => task.id)),
    [selectableTasks],
  );
  const orderedIds = useMemo(
    () => sortedTasks.map((task) => task.id),
    [sortedTasks],
  );
  const selection = useTaskSelection({
    orderedIds,
    isSelectable: (id) => selectableIds.has(id),
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const completedCount = tasks.filter((task) => task.isCompleted).length;
  const canReorder =
    (controls.sortBy ?? "position") === "position" &&
    controls.priorities.length === 0;
  const [isDragging, setIsDragging] = useState(false);
  const { onDragMove, stopAutoScroll } = useEdgeAutoScroll(isDragging);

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

  async function handleAdd() {
    if (!activeWorkspaceId || !draft.trim()) return;
    const title = draft.trim();
    try {
      await createTask({
        workspaceId: activeWorkspaceId,
        title,
        projectId: null,
      });
      setDraft("");
    } catch (error) {
      if (
        notifyMutationError(
          error,
          "Failed to add task",
          `Added "${title}" offline — will sync when you reconnect`,
        )
      ) {
        setDraft("");
      }
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    if (!activeWorkspaceId || !canReorder) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const oldIndex = sortedTasks.findIndex((task) => task.id === activeId);
    const newIndex = sortedTasks.findIndex((task) => task.id === overId);
    if (oldIndex < 0 || newIndex < 0) return;

    let reordered: TaskWithLabels[];

    if (selection.selectionActive && selection.isSelected(activeId)) {
      const block = reorderSelectedBlock(
        sortedTasks,
        selection.selectedIds,
        activeId,
        overId,
      );
      if (!block) return;
      reordered = block;
    } else {
      reordered = arrayMove(sortedTasks, oldIndex, newIndex);
    }

    reorderTasks({
      workspaceId: activeWorkspaceId,
      items: reordered.map((task, index) => ({
        id: task.id,
        position: index,
      })),
    });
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
        <h1 className="font-display text-h1 text-ink">Inbox</h1>
        <p className="text-small text-ink-muted">
          Tasks without a project in {activeWorkspace?.name ?? "this workspace"}.
        </p>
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
        {!canReorder && sortedTasks.length > 0 ? (
          <p className="text-caption text-ink-muted">
            Drag reorder is available in Manual sort only.
          </p>
        ) : null}
        <TaskListToolbar
          showCompleted={showCompleted}
          onShowCompletedChange={setShowCompleted}
          completedCount={completedCount}
        />
        {selectableTasks.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-caption text-ink-muted">
              {selection.selectionActive
                ? "Click rows to toggle · Esc to clear"
                : "⌘/Ctrl-click or Shift-click to select · or use Select all"}
            </p>
            {selectableTasks.length > 1 && !selection.selectionActive ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 text-caption"
                onClick={selection.selectAll}
              >
                Select all
              </Button>
            ) : null}
          </div>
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

      <form
        className="mb-4 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void handleAdd();
        }}
      >
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add a task to your inbox…"
          autoComplete="off"
          enterKeyHint="done"
        />
        <Button type="submit" disabled={!draft.trim()}>
          <PlusIcon className="size-4" />
          Add
        </Button>
      </form>

      {sortedTasks.length === 0 ? (
        <ExpressiveEmptyState variant="inbox-zero" />
      ) : canReorder ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={() => setIsDragging(true)}
          onDragMove={onDragMove}
          onDragCancel={() => {
            setIsDragging(false);
            stopAutoScroll();
          }}
          onDragEnd={(event) => {
            setIsDragging(false);
            stopAutoScroll();
            handleDragEnd(event);
          }}
        >
          <SortableContext
            items={sortedTasks.map((task) => task.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-1">
              {sortedTasks.map((task) => (
                <SelectableTaskRow
                  key={task.id}
                  task={task}
                  selection={selection}
                  sortable
                  onComplete={(id, isCompleted) =>
                    completeTask({ id, input: { isCompleted } })
                  }
                  onTitleChange={(id, title) =>
                    updateTask({ id, input: { title } })
                  }
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <VirtualizedTaskList
          tasks={sortedTasks}
          renderRow={(task) => (
            <SelectableTaskRow
              task={task}
              selection={selection}
              onComplete={(id, isCompleted) =>
                completeTask({ id, input: { isCompleted } })
              }
              onTitleChange={(id, title) =>
                updateTask({ id, input: { title } })
              }
            />
          )}
        />
      )}
    </div>
  );
}
