"use client";

import { useMemo, useState } from "react";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { notifyMutationError } from "@/lib/offline/mutation-feedback";
import { VirtualizedTaskList } from "@/components/tasks/virtualized-task-list";
import { SortableTaskRow, TaskRow } from "@/components/tasks/task-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { TaskWithLabels } from "@/lib/task-types";
import { cn } from "@/lib/utils";

type TaskListProps = {
  tasks: TaskWithLabels[];
  sortable?: boolean;
  showCompleted: boolean;
  onShowCompletedChange: (value: boolean) => void;
  onComplete: (taskId: string, isCompleted: boolean) => void;
  onTitleChange: (taskId: string, title: string) => void;
  onAddTask?: (title: string) => Promise<void>;
  emptyMessage?: string;
  className?: string;
};

export function TaskList({
  tasks,
  sortable = false,
  showCompleted,
  onShowCompletedChange,
  onComplete,
  onTitleChange,
  onAddTask,
  emptyMessage = "No tasks yet",
  className,
}: TaskListProps) {
  const [draft, setDraft] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const visibleTasks = useMemo(
    () => [...tasks].sort((a, b) => a.position - b.position),
    [tasks],
  );

  async function handleAdd() {
    if (!onAddTask || !draft.trim()) return;
    try {
      setIsAdding(true);
      await onAddTask(draft.trim());
      setDraft("");
    } catch (error) {
      if (notifyMutationError(error, "Failed to add task")) {
        setDraft("");
      }
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-end gap-2 px-2 pb-1">
        <Label htmlFor="show-completed" className="text-caption text-ink-muted">
          Show completed
        </Label>
        <Switch
          id="show-completed"
          checked={showCompleted}
          onCheckedChange={onShowCompletedChange}
        />
      </div>

      {visibleTasks.length === 0 ? (
        <p className="px-2 py-6 text-center text-small text-ink-muted">
          {emptyMessage}
        </p>
      ) : (
        <VirtualizedTaskList
          tasks={visibleTasks}
          renderRow={(task) =>
            sortable ? (
              <SortableTaskRow
                task={task}
                onComplete={onComplete}
                onTitleChange={onTitleChange}
              />
            ) : (
              <TaskRow
                task={task}
                onComplete={onComplete}
                onTitleChange={onTitleChange}
              />
            )
          }
        />
      )}

      {onAddTask && (
        <form
          className="flex items-center gap-2 px-2 pt-2"
          onSubmit={(event) => {
            event.preventDefault();
            void handleAdd();
          }}
        >
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Add a task…"
            className="h-8"
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={!draft.trim() || isAdding}
          >
            <PlusIcon className="size-4" />
          </Button>
        </form>
      )}
    </div>
  );
}

export function TaskListToolbar({
  showCompleted,
  onShowCompletedChange,
  onDeleteCompleted,
  completedCount,
}: {
  showCompleted: boolean;
  onShowCompletedChange: (value: boolean) => void;
  onDeleteCompleted?: () => void;
  completedCount: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3 pb-4">
      <div className="flex items-center gap-2">
        <Switch
          id="show-completed-toolbar"
          checked={showCompleted}
          onCheckedChange={onShowCompletedChange}
        />
        <Label htmlFor="show-completed-toolbar" className="text-small text-ink-muted">
          Show completed
        </Label>
      </div>
      {showCompleted && completedCount > 0 && onDeleteCompleted && (
        <Button size="sm" variant="ghost" onClick={onDeleteCompleted}>
          <Trash2Icon className="size-4" />
          Clear completed
        </Button>
      )}
    </div>
  );
}
