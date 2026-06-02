"use client";

import { memo, useMemo, useRef, useState } from "react";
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
import { toast } from "sonner";
import { SortableTaskRow, TaskRow } from "@/components/tasks/task-row";
import { SelectableTaskRow } from "@/components/tasks/selectable-task-row";
import { ExpressiveEmptyState } from "@/components/empty-states/expressive-empty-state";
import type { TaskSelection } from "@/hooks/use-task-selection";
import type { TaskWithLabels } from "@/lib/task-types";
import { cn } from "@/lib/utils";

type DayGroup = {
  dateKey: string;
  label: string;
  tasks: TaskWithLabels[];
};

const DayBucket = memo(function DayBucket({
  group,
  taskIds,
  tasksById,
  onComplete,
  onTitleChange,
  selection,
  canDrag,
}: {
  group: DayGroup;
  taskIds: string[];
  tasksById: Map<string, TaskWithLabels>;
  onComplete: (taskId: string, isCompleted: boolean) => void;
  onTitleChange: (taskId: string, title: string) => void;
  selection?: TaskSelection;
  canDrag: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${group.dateKey}` });

  const tasks = taskIds
    .map((id) => tasksById.get(id))
    .filter((task): task is TaskWithLabels => task !== undefined);

  return (
    <section className="rounded-xl border border-border bg-surface">
      <header className="border-b border-border px-4 py-3">
        <h2 className="font-display text-h3 text-ink">{group.label}</h2>
        <p className="text-caption text-ink-muted">
          {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
        </p>
      </header>
      <div
        ref={setNodeRef}
        className={cn("min-h-[3rem] space-y-1 px-2 py-3", isOver && "bg-accent-subtle/40")}
      >
        {tasks.length === 0 ? (
          <p className="px-2 py-4 text-center text-caption text-ink-muted">
            Drop tasks here
          </p>
        ) : (
          <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
            {tasks.map((task) =>
              selection ? (
                <SelectableTaskRow
                  key={task.id}
                  task={task}
                  selection={selection}
                  sortable={canDrag}
                  onComplete={onComplete}
                  onTitleChange={onTitleChange}
                />
              ) : (
                <SortableTaskRow
                  key={task.id}
                  task={task}
                  onComplete={onComplete}
                  onTitleChange={onTitleChange}
                />
              ),
            )}
          </SortableContext>
        )}
      </div>
    </section>
  );
});

export function ScheduledDayGroups({
  groups,
  workspaceId,
  completedTodayCount = 0,
  onComplete,
  onTitleChange,
  onReschedule,
  selection,
}: {
  groups: DayGroup[];
  workspaceId: string;
  completedTodayCount?: number;
  onComplete: (taskId: string, isCompleted: boolean) => void;
  onTitleChange: (taskId: string, title: string) => void;
  onReschedule: (input: {
    workspaceId: string;
    taskId: string;
    dateKey: string;
    tzOffset: number;
  }) => Promise<void>;
  selection?: TaskSelection;
}) {
  const tzOffset = new Date().getTimezoneOffset();
  const [dragContainers, setDragContainers] = useState<Record<
    string,
    string[]
  > | null>(null);
  const containersRef = useRef<Record<string, string[]>>({});
  const [activeTask, setActiveTask] = useState<TaskWithLabels | null>(null);

  const derivedContainers = useMemo(() => {
    const next: Record<string, string[]> = {};
    for (const group of groups) {
      next[group.dateKey] = group.tasks.map((task) => task.id);
    }
    return next;
  }, [groups]);

  const containers = dragContainers ?? derivedContainers;

  const tasksById = useMemo(() => {
    const map = new Map<string, TaskWithLabels>();
    for (const group of groups) {
      for (const task of group.tasks) {
        map.set(task.id, task);
      }
    }
    return map;
  }, [groups]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function findContainer(taskId: string, state: Record<string, string[]>) {
    for (const [dateKey, ids] of Object.entries(state)) {
      if (ids.includes(taskId)) return dateKey;
    }
    return null;
  }

  const canDrag = !selection?.selectionActive;

  function handleDragStart(event: DragStartEvent) {
    if (!canDrag || event.active.data.current?.type !== "task") return;
    setDragContainers(derivedContainers);
    containersRef.current = derivedContainers;
    setActiveTask(tasksById.get(String(event.active.id)) ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    if (!canDrag || event.active.data.current?.type !== "task") return;
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const state = containersRef.current;
    const activeContainer = findContainer(activeId, state);
    if (!activeContainer) return;

    const overContainer = overId.startsWith("day-")
      ? overId.replace("day-", "")
      : findContainer(overId, state);
    if (!overContainer) return;

    const activeItems = [...(state[activeContainer] ?? [])];
    const activeIndex = activeItems.indexOf(activeId);
    if (activeIndex === -1) return;

    const overItems =
      activeContainer === overContainer
        ? activeItems
        : [...(state[overContainer] ?? [])];

    let overIndex = overId.startsWith("day-")
      ? overItems.length
      : overItems.indexOf(overId);
    if (overIndex < 0) overIndex = overItems.length;

    let next: Record<string, string[]>;
    if (activeContainer === overContainer) {
      if (activeIndex === overIndex) return;
      next = {
        ...state,
        [activeContainer]: arrayMove(activeItems, activeIndex, overIndex),
      };
    } else {
      activeItems.splice(activeIndex, 1);
      overItems.splice(overIndex, 0, activeId);
      next = {
        ...state,
        [activeContainer]: activeItems,
        [overContainer]: overItems,
      };
    }

    containersRef.current = next;
    setDragContainers(next);
  }

  async function handleDragEnd(event: DragEndEvent) {
    if (!canDrag || event.active.data.current?.type !== "task") return;

    const activeId = String(event.active.id);
    const beforeContainer = findContainer(activeId, derivedContainers);
    const afterContainer = findContainer(activeId, containersRef.current);

    setActiveTask(null);
    setDragContainers(null);

    if (!afterContainer || beforeContainer === afterContainer) return;

    try {
      await onReschedule({
        workspaceId,
        taskId: activeId,
        dateKey: afterContainer,
        tzOffset,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reschedule");
    }
  }

  const totalTasks = groups.reduce((sum, group) => sum + group.tasks.length, 0);

  if (totalTasks === 0) {
    return (
      <ExpressiveEmptyState
        variant={completedTodayCount > 0 ? "today-complete" : "nothing-scheduled"}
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
      <div className="space-y-4">
        {groups.map((group) => (
          <DayBucket
            key={group.dateKey}
            group={group}
            taskIds={containers[group.dateKey] ?? []}
            tasksById={tasksById}
            onComplete={onComplete}
            onTitleChange={onTitleChange}
            selection={selection}
            canDrag={canDrag}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <TaskRow
            task={activeTask}
            draggable
            layout={false}
            openDetailOnClick={false}
            onComplete={() => undefined}
            onTitleChange={() => undefined}
            className="cursor-grabbing rounded-lg border border-border bg-surface shadow-drag"
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
