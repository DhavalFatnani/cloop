"use client";

import { useMemo, useRef, useState } from "react";
import {
  DndContext,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVerticalIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { notifyMutationError } from "@/lib/offline/mutation-feedback";
import { SortableTaskRow, TaskRow } from "@/components/tasks/task-row";
import { SelectableTaskRow } from "@/components/tasks/selectable-task-row";
import { TaskListToolbar } from "@/components/tasks/task-list";
import { TaskListControls } from "@/components/tasks/task-list-controls";
import { TaskSelectionBar } from "@/components/tasks/task-selection-bar";
import { ExpressiveEmptyState } from "@/components/empty-states/expressive-empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjectTasks } from "@/hooks/use-tasks";
import { useTaskListControls } from "@/hooks/use-filtered-tasks";
import { useTaskSelection } from "@/hooks/use-task-selection";
import { useSections } from "@/hooks/use-sections";
import { useWorkspaces } from "@/hooks/use-workspaces";
import type { Section } from "@/lib/db";
import type { TaskWithLabels } from "@/lib/task-types";
import type { TaskSelection } from "@/hooks/use-task-selection";
import { cn } from "@/lib/utils";

const UNSECTIONED_CONTAINER_ID = "unsectioned";

function SortableUnsectionedBlock({
  taskIds,
  tasksById,
  showAddSection,
  onAddSection,
  onComplete,
  onTitleChange,
  selection,
  canDrag,
}: {
  taskIds: string[];
  tasksById: Map<string, TaskWithLabels>;
  showAddSection: boolean;
  onAddSection: () => void;
  onComplete: (taskId: string, isCompleted: boolean) => void;
  onTitleChange: (taskId: string, title: string) => void;
  selection: TaskSelection;
  canDrag: boolean;
}) {
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `section-${UNSECTIONED_CONTAINER_ID}`,
  });

  const tasks = taskIds
    .map((id) => tasksById.get(id))
    .filter((task): task is TaskWithLabels => task !== undefined);

  if (tasks.length === 0) return null;

  return (
    <section className="rounded-xl border border-border bg-surface">
      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="font-display text-h3 text-ink">Unsectioned</h2>
          <p className="text-caption text-ink-muted">
            {showAddSection
              ? "Create a section, then drag tasks into it"
              : "Drag tasks into a section below"}
          </p>
        </div>
        {showAddSection && (
          <Button size="sm" variant="outline" onClick={onAddSection}>
            <PlusIcon className="size-4" />
            Add section
          </Button>
        )}
      </header>
      <div
        ref={setDropRef}
        className={cn("px-2 py-3", isOver && "bg-accent-subtle/40")}
      >
        <SortableContext
          items={taskIds}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-1">
            {tasks.map((task) => (
              <SelectableTaskRow
                key={task.id}
                task={task}
                selection={selection}
                sortable={canDrag}
                onComplete={onComplete}
                onTitleChange={onTitleChange}
              />
            ))}
          </div>
        </SortableContext>
      </div>
    </section>
  );
}

function SortableSection({
  section,
  sectionTasks,
  draft,
  onDraftChange,
  onRename,
  onDelete,
  onComplete,
  onTitleChange,
  onAddTask,
  selection,
  canDrag,
}: {
  section: Section;
  sectionTasks: TaskWithLabels[];
  draft: string;
  onDraftChange: (value: string) => void;
  onRename: () => void;
  onDelete: () => void;
  onComplete: (taskId: string, isCompleted: boolean) => void;
  onTitleChange: (taskId: string, title: string) => void;
  onAddTask: () => void;
  selection: TaskSelection;
  canDrag: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id, data: { type: "section" } });

  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `section-${section.id}`,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <section
      ref={setNodeRef}
      style={style}
      className={cn(
        "group/section rounded-xl border border-border bg-surface",
        isDragging && "z-10 opacity-80 shadow-drag",
      )}
    >
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <button
          type="button"
          className="cursor-grab text-ink-muted opacity-0 transition-opacity group-hover/section:opacity-100"
          aria-label="Drag to reorder section"
          {...attributes}
          {...listeners}
        >
          <GripVerticalIcon className="size-4" strokeWidth={1.5} />
        </button>
        <h2 className="font-display flex-1 text-h3 text-ink">{section.name}</h2>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <IconButton
                aria-label={`${section.name} actions`}
                variant="ghost"
                size="icon-xs"
                className="opacity-0 group-hover/section:opacity-100"
              />
            }
          >
            <MoreHorizontalIcon className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={onRename}>
                <PencilIcon className="size-4" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <Trash2Icon className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <div
        ref={setDropRef}
        className={cn("px-2 py-3", isOver && "bg-accent-subtle/40")}
      >
        <SortableContext
          items={sectionTasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-1">
            {sectionTasks.map((task) => (
              <SelectableTaskRow
                key={task.id}
                task={task}
                selection={selection}
                sortable={canDrag}
                sectionId={section.id}
                onComplete={onComplete}
                onTitleChange={onTitleChange}
              />
            ))}
          </div>
        </SortableContext>
        <form
          className="mt-2 flex gap-2 px-2"
          onSubmit={(event) => {
            event.preventDefault();
            onAddTask();
          }}
        >
          <Input
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            placeholder="Add task…"
            className="h-8"
          />
          <Button type="submit" size="sm" variant="outline" disabled={!draft.trim()}>
            <PlusIcon className="size-4" />
          </Button>
        </form>
      </div>
    </section>
  );
}

type ProjectSectionsViewProps = {
  projectId: string;
};

export function ProjectSectionsView({ projectId }: ProjectSectionsViewProps) {
  const { activeWorkspaceId } = useWorkspaces();
  const {
    sections,
    isLoading: sectionsLoading,
    createSection,
    updateSection,
    deleteSection,
    reorderSections,
    isCreating,
  } = useSections(projectId);

  const [showCompleted, setShowCompleted] = useState(false);
  const {
    tasks,
    isLoading: tasksLoading,
    createTask,
    updateTask,
    completeTask,
    reorderTasks,
    bulkCompleteTasks,
    bulkDeleteTasks,
    isBulkPending,
  } = useProjectTasks(activeWorkspaceId, projectId, showCompleted);
  const controls = useTaskListControls();

  const visibleTasks = useMemo(() => {
    let result = [...tasks];
    if (controls.priorities.length > 0) {
      result = result.filter((task) =>
        controls.priorities.includes(task.priority),
      );
    }
    const sortBy = controls.sortBy ?? "position";
    const sortOrder = controls.sortOrder ?? "asc";
    const multiplier = sortOrder === "desc" ? -1 : 1;
    result.sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case "dueDate": {
          const leftTime = a.dueDate
            ? new Date(a.dueDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          const rightTime = b.dueDate
            ? new Date(b.dueDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          cmp = leftTime - rightTime;
          break;
        }
        case "priority":
          cmp = a.priority - b.priority;
          break;
        case "createdAt":
          cmp = a.createdAt.getTime() - b.createdAt.getTime();
          break;
        default:
          cmp = a.position - b.position;
      }
      return cmp * multiplier;
    });
    return result;
  }, [tasks, controls.priorities, controls.sortBy, controls.sortOrder]);

  const selectableTasks = visibleTasks.filter((task) => !task.isCompleted);
  const selection = useTaskSelection({
    orderedIds: visibleTasks.map((task) => task.id),
    isSelectable: (id) => {
      const task = visibleTasks.find((item) => item.id === id);
      return task ? !task.isCompleted : false;
    },
  });
  const canDrag = !selection.selectionActive;

  async function handleBulkComplete() {
    const ids = [...selection.selectedIds];
    if (ids.length === 0) return;
    try {
      await bulkCompleteTasks(ids);
      selection.clearSelection();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to complete tasks",
      );
    }
  }

  async function handleBulkDelete() {
    const ids = [...selection.selectedIds];
    if (ids.length === 0) return;
    try {
      await bulkDeleteTasks(ids);
      selection.clearSelection();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete tasks",
      );
    }
  }

  const [createOpen, setCreateOpen] = useState(false);
  const [renameSection, setRenameSection] = useState<Section | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [dragContainers, setDragContainers] = useState<
    Record<string, string[]> | null
  >(null);
  const taskContainersRef = useRef<Record<string, string[]>>({});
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
    for (const task of visibleTasks) {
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
  }, [visibleTasks, sortedSections]);

  const completedCount = visibleTasks.filter((task) => task.isCompleted).length;

  const unsectionedTasks = useMemo(
    () =>
      [...visibleTasks]
        .filter((task) => !task.sectionId)
        .sort((a, b) => a.position - b.position),
    [visibleTasks],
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
    () => new Map(visibleTasks.map((task) => [task.id, task])),
    [visibleTasks],
  );

  const sectionIdSet = useMemo(
    () => new Set(sortedSections.map((section) => section.id)),
    [sortedSections],
  );

  const collisionDetection: CollisionDetection = (args) => {
    const dragType = args.active.data.current?.type;

    if (dragType === "section") {
      return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter((container) =>
          sectionIdSet.has(String(container.id)),
        ),
      });
    }

    const pointerCollisions = closestCenter(args);
    return pointerCollisions;
  };

  function findTaskContainerIn(
    taskId: string,
    containers: Record<string, string[]>,
  ): string | null {
    for (const [sectionId, ids] of Object.entries(containers)) {
      if (ids.includes(taskId)) return sectionId;
    }
    return null;
  }

  function handleDragStart(event: DragStartEvent) {
    if (!canDrag) return;
    if (event.active.data.current?.type === "task") {
      setDragContainers(derivedContainers);
      taskContainersRef.current = derivedContainers;
      setActiveTask(tasksById.get(String(event.active.id)) ?? null);
    }
  }

  function handleTaskDragOver(event: DragOverEvent) {
    if (!canDrag) return;
    if (event.active.data.current?.type !== "task") return;

    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const containers = taskContainersRef.current;

    const activeContainer = findTaskContainerIn(activeId, containers);
    if (!activeContainer) return;

    const overContainer = overId.startsWith("section-")
      ? overId.replace("section-", "")
      : findTaskContainerIn(overId, containers);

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

    if (activeContainer === overContainer) {
      if (activeIndex === overIndex) return;
    } else if (overItems.indexOf(activeId) === overIndex) {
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

    taskContainersRef.current = next;
    setDragContainers(next);
  }

  async function handleSectionDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sortedSections.findIndex((item) => item.id === active.id);
    const newIndex = sortedSections.findIndex((item) => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(sortedSections, oldIndex, newIndex);
    try {
      await reorderSections({
        projectId,
        items: reordered.map((item, index) => ({
          id: item.id,
          position: index,
        })),
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to reorder sections",
      );
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const dragType = event.active.data.current?.type;

    if (dragType === "section") {
      await handleSectionDragEnd(event);
      return;
    }

    if (dragType === "task") {
      const containers = taskContainersRef.current;
      setActiveTask(null);
      persistTaskOrder(containers);
      setDragContainers(null);
    }
  }

  function persistTaskOrder(containers: Record<string, string[]>) {
    if (!activeWorkspaceId) return;

    const items = Object.entries(containers).flatMap(([containerId, ids]) =>
      ids.map((id, position) => ({
        id,
        position,
        sectionId:
          containerId === UNSECTIONED_CONTAINER_ID ? null : containerId,
      })),
    );

    if (items.length === 0) return;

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

  async function handleCreate() {
    if (!name.trim()) return;
    try {
      setError(null);
      await createSection({ name: name.trim() });
      setCreateOpen(false);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create section");
    }
  }

  async function handleRename() {
    if (!renameSection || !name.trim()) return;
    try {
      setError(null);
      await updateSection({
        id: renameSection.id,
        input: { name: name.trim() },
      });
      setRenameSection(null);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rename section");
    }
  }

  async function handleDelete(section: Section) {
    try {
      await deleteSection(section.id);
      toast.success(`Deleted ${section.name}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete section",
      );
    }
  }

  async function handleAddTask(sectionId: string) {
    if (!activeWorkspaceId) return;
    const title = drafts[sectionId]?.trim();
    if (!title) return;
    try {
      await createTask({
        workspaceId: activeWorkspaceId,
        projectId,
        sectionId,
        title,
      });
      setDrafts((current) => ({ ...current, [sectionId]: "" }));
    } catch (err) {
      if (
        notifyMutationError(
          err,
          "Failed to add task",
          `Added "${title}" offline — will sync when you reconnect`,
        )
      ) {
        setDrafts((current) => ({ ...current, [sectionId]: "" }));
      }
    }
  }

  const hasSections = sortedSections.length > 0;
  const hasUnsectioned = unsectionedTasks.length > 0;
  const openCreateSection = () => {
    setName("");
    setError(null);
    setCreateOpen(true);
  };

  if (sectionsLoading || tasksLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-small text-ink-muted">
          {sortedSections.length}{" "}
          {sortedSections.length === 1 ? "section" : "sections"}
        </p>
        <Button size="sm" variant="outline" onClick={openCreateSection}>
          <PlusIcon className="size-4" />
          Add section
        </Button>
      </div>

      <TaskListControls
        priorities={controls.priorities}
        onPrioritiesChange={controls.setPriorities}
        sortBy={controls.sortBy ?? "position"}
        onSortByChange={controls.setSortBy}
        sortOrder={controls.sortOrder ?? "asc"}
        onSortOrderChange={controls.setSortOrder}
        className="mb-4"
      />

      <TaskListToolbar
        showCompleted={showCompleted}
        onShowCompletedChange={setShowCompleted}
        completedCount={completedCount}
      />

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

      {!hasSections && !hasUnsectioned ? (
        <ExpressiveEmptyState
          variant="empty-project"
          action={
            <Button onClick={openCreateSection}>
              <PlusIcon className="size-4" />
              Add section
            </Button>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragOver={handleTaskDragOver}
          onDragEnd={handleDragEnd}
        >
          {hasUnsectioned && (
            <div className={hasSections ? "mb-4" : undefined}>
              <SortableUnsectionedBlock
                taskIds={taskContainers[UNSECTIONED_CONTAINER_ID] ?? []}
                tasksById={tasksById}
                showAddSection={!hasSections}
                onAddSection={openCreateSection}
                selection={selection}
                canDrag={canDrag}
                onComplete={(id, isCompleted) =>
                  completeTask({ id, input: { isCompleted } })
                }
                onTitleChange={(id, title) =>
                  updateTask({ id, input: { title } })
                }
              />
            </div>
          )}

          {hasSections && (
            <SortableContext
              items={sortedSections.map((section) => section.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4">
                {sortedSections.map((section) => {
                  const sectionTaskIds = taskContainers[section.id] ?? [];
                  const sectionTasks = sectionTaskIds
                    .map((id) => tasksById.get(id))
                    .filter(
                      (task): task is TaskWithLabels => task !== undefined,
                    );

                  return (
                    <SortableSection
                      key={section.id}
                      section={section}
                      sectionTasks={sectionTasks}
                      draft={drafts[section.id] ?? ""}
                      onDraftChange={(value) =>
                        setDrafts((current) => ({
                          ...current,
                          [section.id]: value,
                        }))
                      }
                      onRename={() => {
                        setRenameSection(section);
                        setName(section.name);
                        setError(null);
                      }}
                      onDelete={() => handleDelete(section)}
                      onComplete={(id, isCompleted) =>
                        completeTask({ id, input: { isCompleted } })
                      }
                      onTitleChange={(id, title) =>
                        updateTask({ id, input: { title } })
                      }
                      onAddTask={() => handleAddTask(section.id)}
                      selection={selection}
                      canDrag={canDrag}
                    />
                  );
                })}
              </div>
            </SortableContext>
          )}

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
      )}

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCreateOpen(false);
            setName("");
            setError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">New section</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="section-name">Name</Label>
            <Input
              id="section-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Section name"
              autoFocus
            />
            {error && <p className="text-destructive text-small">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!name.trim() || isCreating}
              onClick={handleCreate}
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!renameSection}
        onOpenChange={(open) => {
          if (!open) {
            setRenameSection(null);
            setName("");
            setError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">Rename section</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rename-section">Name</Label>
            <Input
              id="rename-section"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />
            {error && <p className="text-destructive text-small">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameSection(null)}>
              Cancel
            </Button>
            <Button disabled={!name.trim()} onClick={handleRename}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
