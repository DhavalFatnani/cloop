"use client";

import { memo, useCallback, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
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
import { SortableTaskRow, TaskRow } from "@/components/tasks/task-row";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useSections } from "@/hooks/use-sections";
import { useProjectTasks } from "@/hooks/use-tasks";
import { useWorkspaces } from "@/hooks/use-workspaces";
import type { TaskWithLabels } from "@/lib/task-types";
import { cn } from "@/lib/utils";

const UNSECTIONED_CONTAINER_ID = "unsectioned";

const BoardColumn = memo(function BoardColumn({
  columnId,
  title,
  taskIds,
  tasksById,
  draft,
  onDraftChange,
  onAddTask,
  onComplete,
  onTitleChange,
}: {
  columnId: string;
  title: string;
  taskIds: string[];
  tasksById: Map<string, TaskWithLabels>;
  draft: string;
  onDraftChange: (columnId: string, value: string) => void;
  onAddTask: (columnId: string, title: string) => void;
  onComplete: (taskId: string, isCompleted: boolean) => void;
  onTitleChange: (taskId: string, title: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `section-${columnId}` });
  const tasks = taskIds
    .map((id) => tasksById.get(id))
    .filter((task): task is TaskWithLabels => task !== undefined);

  return (
    <div className="flex w-72 shrink-0 flex-col rounded-xl border border-border bg-surface">
      <header className="border-b border-border px-3 py-2.5">
        <h2 className="font-display text-h3 text-ink">{title}</h2>
        <p className="text-caption text-ink-muted">
          {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
        </p>
      </header>
      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-[12rem] flex-1 flex-col gap-1 px-2 py-2",
          isOver && "bg-accent-subtle/40",
        )}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskRow
              key={task.id}
              task={task}
              sectionId={columnId === UNSECTIONED_CONTAINER_ID ? undefined : columnId}
              onComplete={onComplete}
              onTitleChange={onTitleChange}
            />
          ))}
        </SortableContext>
        <form
          className="mt-1 flex gap-1"
          onSubmit={(event) => {
            event.preventDefault();
            onAddTask(columnId, draft);
          }}
        >
          <Input
            value={draft}
            onChange={(event) => onDraftChange(columnId, event.target.value)}
            placeholder="Add task…"
            className="h-8 text-small"
            autoComplete="off"
            enterKeyHint="done"
          />
          <Button type="submit" size="sm" variant="outline" disabled={!draft.trim()}>
            <PlusIcon className="size-4" />
          </Button>
        </form>
      </div>
    </div>
  );
});

export function ProjectBoardView({ projectId }: { projectId: string }) {
  const { activeWorkspaceId } = useWorkspaces();
  const { sections, isLoading: sectionsLoading } = useSections(projectId);
  const {
    tasks,
    isLoading: tasksLoading,
    createTask,
    updateTask,
    completeTask,
    reorderTasks,
  } = useProjectTasks(activeWorkspaceId, projectId, false);

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [dragContainers, setDragContainers] = useState<
    Record<string, string[]> | null
  >(null);
  const containersRef = useRef<Record<string, string[]>>({});
  const [activeTask, setActiveTask] = useState<TaskWithLabels | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const sortedSections = useMemo(
    () => [...sections].sort((a, b) => a.position - b.position),
    [sections],
  );

  const tasksBySection = useMemo(() => {
    const map = new Map<string, TaskWithLabels[]>();
    for (const section of sortedSections) {
      map.set(section.id, []);
    }
    for (const task of tasks) {
      if (task.sectionId && map.has(task.sectionId)) {
        map.get(task.sectionId)!.push(task);
      }
    }
    for (const [key, list] of map) {
      map.set(
        key,
        [...list].sort((a, b) => a.position - b.position),
      );
    }
    return map;
  }, [tasks, sortedSections]);

  const unsectionedTasks = useMemo(
    () =>
      [...tasks]
        .filter((task) => !task.sectionId)
        .sort((a, b) => a.position - b.position),
    [tasks],
  );

  const derivedContainers = useMemo(() => {
    const next: Record<string, string[]> = {
      [UNSECTIONED_CONTAINER_ID]: unsectionedTasks.map((task) => task.id),
    };
    for (const section of sortedSections) {
      next[section.id] = (tasksBySection.get(section.id) ?? []).map(
        (task) => task.id,
      );
    }
    return next;
  }, [tasksBySection, sortedSections, unsectionedTasks]);

  const taskContainers = dragContainers ?? derivedContainers;
  const tasksById = useMemo(
    () => new Map(tasks.map((task) => [task.id, task])),
    [tasks],
  );

  function findContainer(taskId: string, containers: Record<string, string[]>) {
    for (const [containerId, ids] of Object.entries(containers)) {
      if (ids.includes(taskId)) return containerId;
    }
    return null;
  }

  function handleDragStart(event: DragStartEvent) {
    if (event.active.data.current?.type === "task") {
      setDragContainers(derivedContainers);
      containersRef.current = derivedContainers;
      setActiveTask(tasksById.get(String(event.active.id)) ?? null);
    }
  }

  function handleDragOver(event: DragOverEvent) {
    if (event.active.data.current?.type !== "task") return;
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const containers = containersRef.current;

    const activeContainer = findContainer(activeId, containers);
    if (!activeContainer) return;

    const overContainer = overId.startsWith("section-")
      ? overId.replace("section-", "")
      : findContainer(overId, containers);
    if (!overContainer) return;

    const activeItems = [...(containers[activeContainer] ?? [])];
    const activeIndex = activeItems.indexOf(activeId);
    if (activeIndex === -1) return;

    const overItems =
      activeContainer === overContainer
        ? activeItems
        : [...(containers[overContainer] ?? [])];

    let overIndex = overId.startsWith("section-")
      ? overItems.length
      : overItems.indexOf(overId);
    if (overIndex < 0) overIndex = overItems.length;

    if (activeContainer === overContainer && activeIndex === overIndex) return;
    if (
      activeContainer !== overContainer &&
      overItems.indexOf(activeId) === overIndex
    ) {
      return;
    }

    let next: Record<string, string[]>;
    if (activeContainer === overContainer) {
      next = {
        ...containers,
        [activeContainer]: arrayMove(activeItems, activeIndex, overIndex),
      };
    } else {
      activeItems.splice(activeIndex, 1);
      overItems.splice(overIndex, 0, activeId);
      next = {
        ...containers,
        [activeContainer]: activeItems,
        [overContainer]: overItems,
      };
    }

    containersRef.current = next;
    setDragContainers(next);
  }

  function handleDragEnd(event: DragEndEvent) {
    if (event.active.data.current?.type !== "task") return;
    const containers = containersRef.current;
    setActiveTask(null);
    setDragContainers(null);

    if (!activeWorkspaceId) return;

    const items = Object.entries(containers).flatMap(([containerId, ids]) =>
      ids.map((id, position) => ({
        id,
        position,
        sectionId:
          containerId === UNSECTIONED_CONTAINER_ID ? null : containerId,
      })),
    );

    reorderTasks(
      { workspaceId: activeWorkspaceId, items },
      {
        onError: (err) => {
          toast.error(
            err instanceof Error ? err.message : "Failed to reorder tasks",
          );
        },
      },
    );
  }

  // Stable callbacks so memoized BoardColumns don't re-render on every drag-over
  // tick or keystroke in a sibling column. The draft value is passed in (rather
  // than read from state) to keep handleAddTask free of a `drafts` dependency.
  const handleDraftChange = useCallback((columnId: string, value: string) => {
    setDrafts((current) => ({ ...current, [columnId]: value }));
  }, []);

  const handleAddTask = useCallback(
    async (columnId: string, rawTitle: string) => {
      if (!activeWorkspaceId) return;
      const title = rawTitle.trim();
      if (!title) return;
      const sectionId =
        columnId === UNSECTIONED_CONTAINER_ID ? null : columnId;
      try {
        await createTask({
          workspaceId: activeWorkspaceId,
          projectId,
          sectionId,
          title,
        });
        setDrafts((current) => ({ ...current, [columnId]: "" }));
      } catch (err) {
        if (notifyMutationError(err, "Failed to add task")) {
          setDrafts((current) => ({ ...current, [columnId]: "" }));
        }
      }
    },
    [activeWorkspaceId, projectId, createTask],
  );

  const handleComplete = useCallback(
    (id: string, isCompleted: boolean) =>
      completeTask({ id, input: { isCompleted } }),
    [completeTask],
  );

  const handleTitleChange = useCallback(
    (id: string, title: string) => updateTask({ id, input: { title } }),
    [updateTask],
  );

  if (sectionsLoading || tasksLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4">
        <Skeleton className="h-80 w-72 shrink-0 rounded-xl" />
        <Skeleton className="h-80 w-72 shrink-0 rounded-xl" />
      </div>
    );
  }

  const columns: { id: string; title: string }[] = [
    ...(unsectionedTasks.length > 0 || sortedSections.length === 0
      ? [{ id: UNSECTIONED_CONTAINER_ID, title: "Unsectioned" }]
      : []),
    ...sortedSections.map((section) => ({
      id: section.id,
      title: section.name,
    })),
  ];

  if (columns.length === 0) {
    return (
      <EmptyState
        title="No sections yet"
        description="Add sections in list view, then organize tasks on the board."
      />
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="-mx-2 flex gap-4 overflow-x-auto px-2 pb-4">
        {columns.map((column) => (
          <BoardColumn
            key={column.id}
            columnId={column.id}
            title={column.title}
            taskIds={taskContainers[column.id] ?? []}
            tasksById={tasksById}
            draft={drafts[column.id] ?? ""}
            onDraftChange={handleDraftChange}
            onAddTask={handleAddTask}
            onComplete={handleComplete}
            onTitleChange={handleTitleChange}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask ? (
          <TaskRow
            task={activeTask}
            onComplete={() => undefined}
            onTitleChange={() => undefined}
            draggable
            layout={false}
            className="shadow-drag"
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
