"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
} from "lucide-react";
import { toast } from "sonner";
import { notifyMutationError } from "@/lib/offline/mutation-feedback";
import { ScheduledDayGroups } from "@/components/tasks/scheduled-day-groups";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjectTasks } from "@/hooks/use-tasks";
import { useRescheduleTask } from "@/hooks/use-reschedule-task";
import { useWorkspaces } from "@/hooks/use-workspaces";
import {
  addCalendarDays,
  calendarDateKey,
  formatDayHeading,
  localDateKey,
  monthGridKeys,
  weekDateKeys,
} from "@/lib/scheduling/dates";
import type { TaskWithLabels } from "@/lib/task-types";
import { cn } from "@/lib/utils";
import { useTaskDetailStore } from "@/stores/task-detail-store";

type CalendarMode = "week" | "month";

function MonthDayCell({
  dateKey,
  inMonth,
  tasks,
  onQuickAdd,
}: {
  dateKey: string;
  inMonth: boolean;
  tasks: TaskWithLabels[];
  onQuickAdd: (dateKey: string) => void;
}) {
  const openTask = useTaskDetailStore((state) => state.openTask);
  const dayNum = Number.parseInt(dateKey.slice(8, 10), 10);

  return (
    <div
      className={cn(
        "flex min-h-[6.5rem] flex-col rounded-lg border border-border bg-surface p-1.5",
        !inMonth && "opacity-50",
      )}
    >
      <div className="mb-1 flex items-center justify-between gap-1">
        <span className="text-caption font-medium text-ink">{dayNum}</span>
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          className="size-6 text-ink-muted"
          onClick={() => onQuickAdd(dateKey)}
        >
          <PlusIcon className="size-3.5" />
        </Button>
      </div>
      <div className="space-y-0.5 overflow-hidden">
        {tasks.slice(0, 3).map((task) => (
          <button
            key={task.id}
            type="button"
            onClick={() => openTask(task.id)}
            className="block w-full truncate rounded px-1 py-0.5 text-left text-caption text-ink hover:bg-accent-subtle/50"
          >
            {task.title}
          </button>
        ))}
        {tasks.length > 3 ? (
          <p className="px-1 text-caption text-ink-muted">
            +{tasks.length - 3} more
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function ProjectCalendarView({ projectId }: { projectId: string }) {
  const { activeWorkspaceId } = useWorkspaces();
  const tzOffset = new Date().getTimezoneOffset();
  const todayKey = localDateKey(new Date());
  const [mode, setMode] = useState<CalendarMode>("week");
  const [anchorDateKey, setAnchorDateKey] = useState(todayKey);

  const {
    tasks,
    isLoading,
    createTask,
    updateTask,
    completeTask,
  } = useProjectTasks(activeWorkspaceId, projectId, false);

  const { rescheduleTask } = useRescheduleTask(activeWorkspaceId, projectId);

  const scheduledTasks = useMemo(
    () =>
      tasks.filter(
        (task) => !task.isCompleted && task.dueDate,
      ),
    [tasks],
  );

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskWithLabels[]>();
    for (const task of scheduledTasks) {
      if (!task.dueDate) continue;
      const key = calendarDateKey(task.dueDate, tzOffset);
      const list = map.get(key) ?? [];
      list.push(task);
      map.set(key, list);
    }
    for (const [key, list] of map) {
      map.set(
        key,
        [...list].sort((a, b) => a.position - b.position),
      );
    }
    return map;
  }, [scheduledTasks, tzOffset]);

  const monthKey = anchorDateKey.slice(0, 7);
  const weekKeys = weekDateKeys(anchorDateKey);
  const monthCells = monthGridKeys(monthKey);

  const weekGroups = useMemo(
    () =>
      weekKeys.map((dateKey) => ({
        dateKey,
        label: formatDayHeading(dateKey, tzOffset),
        tasks: tasksByDate.get(dateKey) ?? [],
      })),
    [weekKeys, tasksByDate, tzOffset],
  );

  function shiftAnchor(days: number) {
    setAnchorDateKey((current) => addCalendarDays(current, days));
  }

  async function handleQuickAdd(dateKey: string) {
    if (!activeWorkspaceId) return;
    const title = window.prompt("Task title");
    if (!title?.trim()) return;
    try {
      const noonUtc = new Date(`${dateKey}T12:00:00.000Z`);
      const dueDate = new Date(
        noonUtc.getTime() + tzOffset * 60 * 1000,
      ).toISOString();
      await createTask({
        workspaceId: activeWorkspaceId,
        projectId,
        title: title.trim(),
        dueDate,
        dueHasTime: false,
      });
    } catch (err) {
      notifyMutationError(err, "Failed to add task");
    }
  }

  const heading =
    mode === "week"
      ? `${formatDayHeading(weekKeys[0], tzOffset)} – ${formatDayHeading(weekKeys[6], tzOffset)}`
      : new Date(`${monthKey}-01T12:00:00.000Z`).toLocaleDateString(undefined, {
          month: "long",
          year: "numeric",
        });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            size="icon-sm"
            variant="outline"
            onClick={() => shiftAnchor(mode === "week" ? -7 : -30)}
          >
            <ChevronLeftIcon className="size-4" />
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            onClick={() => setAnchorDateKey(todayKey)}
          >
            Today
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            onClick={() => shiftAnchor(mode === "week" ? 7 : 30)}
          >
            <ChevronRightIcon className="size-4" />
          </Button>
          <h2 className="font-display text-h3 text-ink">{heading}</h2>
        </div>
        <SegmentedControl
          value={mode}
          onValueChange={setMode}
          options={[
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
          ]}
        />
      </div>

      {mode === "week" ? (
        activeWorkspaceId ? (
          <ScheduledDayGroups
            groups={weekGroups}
            workspaceId={activeWorkspaceId}
            onComplete={(id, isCompleted) =>
              completeTask({ id, input: { isCompleted } })
            }
            onTitleChange={(id, title) => updateTask({ id, input: { title } })}
            onReschedule={async (input) => {
              await rescheduleTask(input);
            }}
          />
        ) : null
      ) : (
        <>
          <div className="grid grid-cols-7 gap-1 text-center text-caption text-ink-muted">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => (
              <div key={label}>{label}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthCells.map((cell) => (
              <MonthDayCell
                key={cell.dateKey}
                dateKey={cell.dateKey}
                inMonth={cell.inMonth}
                tasks={tasksByDate.get(cell.dateKey) ?? []}
                onQuickAdd={(dateKey) => void handleQuickAdd(dateKey)}
              />
            ))}
          </div>
          <p className="text-caption text-ink-muted">
            Switch to week view to drag tasks between days. Click + on a day to
            quick-add a scheduled task.
          </p>
        </>
      )}
    </div>
  );
}
