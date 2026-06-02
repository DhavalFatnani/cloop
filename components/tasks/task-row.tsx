"use client";

import { memo, useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  CheckIcon,
  ChevronRightIcon,
  GripVerticalIcon,
  PaperclipIcon,
  RepeatIcon,
  Trash2Icon,
} from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { LoopCheckbox } from "@/components/ui/checkbox";
import { Chip, PriorityChip } from "@/components/ui/chip";
import { IconButton } from "@/components/ui/icon-button";
import { useIsMobile } from "@/hooks/use-mobile";
import { useRelativeTimeTick } from "@/hooks/use-relative-time-tick";
import { useRescheduleTask } from "@/hooks/use-reschedule-task";
import { useSwipeTaskRow } from "@/hooks/use-swipe-task-row";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { useTaskDetailStore } from "@/stores/task-detail-store";
import { recordRecentTask } from "@/lib/command/recent";
import { addCalendarDays } from "@/lib/scheduling/dates";
import { isTaskSnoozed, markTaskSnoozed } from "@/lib/tasks/snooze";
import { isOptimisticId } from "@/lib/offline/mutation-queue";
import type { TaskWithLabels } from "@/lib/task-types";
import {
  formatDeadline,
  formatDueDate,
  formatEstimatedMinutes,
  getDueChipTone,
  getLabelColorClass,
  getTaskStateFlags,
} from "@/lib/task-ui";
import { cn } from "@/lib/utils";

/** Record a recent task off the interaction path so row clicks stay snappy. */
function deferRecordRecentTask(task: TaskWithLabels) {
  const run = () => recordRecentTask({ id: task.id, title: task.title });
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(run);
  } else {
    setTimeout(run, 0);
  }
}

type TaskRowProps = {
  task: TaskWithLabels;
  onComplete: (taskId: string, isCompleted: boolean) => void;
  onTitleChange: (taskId: string, title: string) => void;
  onDelete?: (taskId: string) => void;
  draggable?: boolean;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  className?: string;
  /** When false, row click does not open the detail sheet (e.g. subtasks in sheet). */
  openDetailOnClick?: boolean;
  /** Disable layout animation while a drag is in progress (reduces flicker). */
  layout?: boolean;
  /** Multi-select: row is highlighted when selected. */
  selected?: boolean;
  /** Multi-select: show selection affordance and handle modifier clicks. */
  selectionActive?: boolean;
  onSelectionClick?: (event: React.MouseEvent) => boolean;
};

function TaskRowComponent({
  task,
  onComplete,
  onTitleChange,
  onDelete,
  draggable = false,
  dragHandleProps,
  className,
  openDetailOnClick = true,
  layout = true,
  selected = false,
  selectionActive = false,
  onSelectionClick,
}: TaskRowProps) {
  const openTask = useTaskDetailStore((state) => state.openTask);
  const isMobile = useIsMobile();
  const { activeWorkspaceId } = useWorkspaces();
  const { rescheduleTask, asOf } = useRescheduleTask(
    activeWorkspaceId,
    task.projectId,
  );
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [isSnoozed, setIsSnoozed] = useState(false);
  useRelativeTimeTick();

  useEffect(() => {
    setIsSnoozed(isTaskSnoozed(task.id));
  }, [task.id]);

  const swipeHandlers = useSwipeTaskRow({
    enabled: isMobile && !editing && !task.isCompleted,
    onSwipeRight: () => onComplete(task.id, true),
    onSwipeLeft: () => {
      if (!activeWorkspaceId) return;
      const nextDay = addCalendarDays(asOf, 1);
      markTaskSnoozed(task.id, new Date(`${nextDay}T12:00:00`));
      setIsSnoozed(true);
      void rescheduleTask({
        workspaceId: activeWorkspaceId,
        taskId: task.id,
        dateKey: nextDay,
      });
    },
  });

  const stateFlags = getTaskStateFlags(task, new Date(), { snoozed: isSnoozed });
  const dueLabel = formatDueDate(task.dueDate, task.dueHasTime);
  const deadlineLabel = formatDeadline(task.deadline);
  const durationLabel = formatEstimatedMinutes(task.estimatedMinutes);
  const dueTone = getDueChipTone(stateFlags);

  function commitTitle() {
    const trimmed = title.trim();
    if (trimmed && trimmed !== task.title) {
      onTitleChange(task.id, trimmed);
    } else {
      setTitle(task.title);
    }
    setEditing(false);
  }

  function openDetail() {
    deferRecordRecentTask(task);
    openTask(task.id);
  }

  function handleOpenDetail(event?: React.MouseEvent) {
    if (event && onSelectionClick?.(event)) return;
    if (!editing && openDetailOnClick) {
      openDetail();
    }
  }

  return (
    <motion.div
      layout={layout}
      initial={false}
      data-task-row
      data-task-id={task.id}
      onClick={(event) => handleOpenDetail(event)}
      {...swipeHandlers}
      className={cn(
        "group/task flex items-start gap-2 rounded-lg border border-transparent px-2 py-2",
        "transition-[background-color,border-color,transform] duration-150",
        "hover:border-border hover:bg-surface active:scale-[0.995]",
        openDetailOnClick && "cursor-pointer",
        task.isCompleted && "opacity-60",
        selected && "border-accent/40 bg-accent-subtle/60 ring-1 ring-accent/20",
        selectionActive && !selected && "hover:border-accent/20",
        stateFlags.overdue && !task.isCompleted && "border-danger/20 bg-danger/5",
        className,
      )}
    >
      {draggable && (
        <button
          type="button"
          aria-label="Drag to reorder (press Space to lift, arrow keys to move)"
          className="mt-0.5 shrink-0 cursor-grab rounded text-ink-muted opacity-40 group-hover/task:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none"
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
          {...dragHandleProps}
        >
          <GripVerticalIcon className="size-4" strokeWidth={1.5} />
        </button>
      )}
      {(selectionActive || selected) && (
        <button
          type="button"
          aria-label={selected ? "Deselect task" : "Select task"}
          aria-pressed={selected}
          className={cn(
            "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded border transition-colors",
            selected
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border bg-surface text-transparent hover:border-accent/50",
          )}
          onClick={(event) => {
            event.stopPropagation();
            if (!onSelectionClick) return;
            const firstPick = !selectionActive && !selected;
            onSelectionClick({
              ...event,
              metaKey: event.metaKey || firstPick,
              ctrlKey: event.ctrlKey || firstPick,
              preventDefault: () => event.preventDefault(),
              stopPropagation: () => event.stopPropagation(),
            });
          }}
        >
          {selected ? (
            <CheckIcon className="size-3" strokeWidth={2.5} />
          ) : null}
        </button>
      )}
      <div
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <LoopCheckbox
          checked={task.isCompleted}
          onCheckedChange={(checked) => onComplete(task.id, checked)}
          aria-label={`Complete ${task.title}`}
        />
      </div>
      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={commitTitle}
            onKeyDown={(event) => {
              if (event.key === "Enter") commitTitle();
              if (event.key === "Escape") {
                setTitle(task.title);
                setEditing(false);
              }
            }}
            className="w-full bg-transparent text-body text-ink outline-none"
            autoFocus
            onClick={(event) => event.stopPropagation()}
          />
        ) : (
          <span
            className={cn(
              "block text-body text-ink",
              task.isCompleted && "text-ink-muted line-through",
            )}
            onDoubleClick={(event) => {
              event.stopPropagation();
              setEditing(true);
            }}
          >
            {task.title}
          </span>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {isOptimisticId(task.id) && (
            <Chip size="sm" tone="warning" variant="soft">
              Pending sync
            </Chip>
          )}
          {task.priority < 4 && (
            <PriorityChip priority={task.priority as 1 | 2 | 3 | 4} size="sm" />
          )}
          {dueLabel && (
            <Chip size="sm" tone={dueTone} variant="soft">
              {dueLabel}
            </Chip>
          )}
          {deadlineLabel && (
            <Chip
              size="sm"
              tone={stateFlags.deadlineOverdue ? "danger" : "warning"}
              variant="soft"
            >
              {deadlineLabel}
            </Chip>
          )}
          {stateFlags.recurring && (
            <Chip size="sm" variant="outline" className="gap-1">
              <RepeatIcon className="size-3" strokeWidth={1.5} />
              Repeats
            </Chip>
          )}
          {stateFlags.snoozed && (
            <Chip size="sm" tone="warning" variant="soft">
              Snoozed
            </Chip>
          )}
          {stateFlags.blocked && (
            <Chip size="sm" tone="danger" variant="soft">
              Blocked
            </Chip>
          )}
          {durationLabel && (
            <Chip size="sm" variant="outline">
              {durationLabel}
            </Chip>
          )}
          {(task.attachmentCount ?? 0) > 0 && (
            <Chip size="sm" variant="outline" className="gap-1">
              <PaperclipIcon className="size-3" strokeWidth={1.5} />
              {task.attachmentCount}
            </Chip>
          )}
          {task.labels.map((label) => (
            <span
              key={label.id}
              className={cn(
                "inline-flex h-5 items-center rounded-full border px-1.5 text-caption font-medium",
                getLabelColorClass(label.color),
              )}
            >
              {label.name}
            </span>
          ))}
        </div>
      </div>
      {openDetailOnClick && (
        <button
          type="button"
          aria-label={`Open details for ${task.title}`}
          onClick={(event) => {
            event.stopPropagation();
            openDetail();
          }}
          className="mt-0.5 shrink-0 rounded text-ink-muted opacity-0 transition-opacity group-hover/task:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-none"
        >
          <ChevronRightIcon className="size-4" strokeWidth={1.5} aria-hidden />
        </button>
      )}
      {onDelete && (
        <IconButton
          aria-label={`Delete ${task.title}`}
          variant="ghost"
          size="icon-xs"
          className="mt-0.5 shrink-0 text-ink-muted opacity-0 hover:text-danger group-hover/task:opacity-100"
          onClick={(event) => {
            event.stopPropagation();
            onDelete(task.id);
          }}
        >
          <Trash2Icon className="size-3.5" strokeWidth={1.5} />
        </IconButton>
      )}
    </motion.div>
  );
}

export const TaskRow = memo(TaskRowComponent);

function SortableTaskRowComponent(
  props: Omit<TaskRowProps, "draggable" | "dragHandleProps"> & {
    sectionId?: string;
    isDragOverlay?: boolean;
  },
) {
  const { sectionId, isDragOverlay, ...rowProps } = props;
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: rowProps.task.id,
    data: { type: "task", sectionId },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        isDragging && !isDragOverlay && "opacity-40",
        isDragOverlay && "rounded-lg bg-surface shadow-drag",
      )}
    >
      <TaskRow
        {...rowProps}
        draggable
        layout={(rowProps.layout ?? true) && !isDragging && !isDragOverlay}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

export const SortableTaskRow = memo(SortableTaskRowComponent);
