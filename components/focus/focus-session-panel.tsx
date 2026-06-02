"use client";

import { TargetIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Chip, PriorityChip } from "@/components/ui/chip";
import type { TaskWithLabels } from "@/lib/task-types";
import { formatEstimatedMinutes } from "@/lib/task-ui";
import { sumEstimatedMinutes } from "@/lib/focus/task-filters";
import { cn } from "@/lib/utils";

type FocusSessionPanelProps = {
  plannedTasks: { id: string; title: string }[];
  plannedTaskDetails: TaskWithLabels[];
  onRemove: (taskId: string) => void;
  onClear: () => void;
  onStart: () => void;
  disabled?: boolean;
};

export function FocusSessionPanel({
  plannedTasks,
  plannedTaskDetails,
  onRemove,
  onClear,
  onStart,
  disabled,
}: FocusSessionPanelProps) {
  const totalMinutes = sumEstimatedMinutes(plannedTaskDetails);
  const durationLabel = formatEstimatedMinutes(totalMinutes || null);

  const detailsById = new Map(
    plannedTaskDetails.map((task) => [task.id, task]),
  );

  return (
    <aside className="flex min-h-0 w-full flex-col rounded-xl border border-border bg-surface lg:w-80 lg:shrink-0">
      <header className="border-b border-border px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-h3 text-ink">Session plan</h2>
            <p className="text-caption text-ink-muted">
              {plannedTasks.length}{" "}
              {plannedTasks.length === 1 ? "task" : "tasks"}
              {durationLabel ? ` · ${durationLabel} estimated` : ""}
            </p>
          </div>
          {plannedTasks.length > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-caption"
              onClick={onClear}
            >
              Clear
            </Button>
          ) : null}
        </div>
      </header>

      <ScrollArea className="min-h-0 flex-1 px-2 py-2">
        {plannedTasks.length === 0 ? (
          <p className="px-2 py-8 text-center text-small text-ink-muted">
            Select tasks from the list to build your session queue.
          </p>
        ) : (
          <ul className="space-y-1">
            {plannedTasks.map((planned) => {
              const task = detailsById.get(planned.id);
              const estimate = task
                ? formatEstimatedMinutes(task.estimatedMinutes)
                : null;

              return (
                <li
                  key={planned.id}
                  className="group flex items-start gap-2 rounded-lg border border-transparent px-2 py-2 hover:border-border hover:bg-paper/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-small text-ink">
                      {planned.title}
                    </p>
                    {task ? (
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {task.priority < 4 ? (
                          <PriorityChip
                            priority={task.priority as 1 | 2 | 3 | 4}
                            size="sm"
                          />
                        ) : null}
                        {estimate ? (
                          <Chip size="sm" variant="outline">
                            {estimate}
                          </Chip>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${planned.title}`}
                    onClick={() => onRemove(planned.id)}
                    className={cn(
                      "mt-0.5 shrink-0 rounded p-1 text-ink-muted opacity-0 transition-opacity",
                      "hover:bg-surface hover:text-ink group-hover:opacity-100",
                    )}
                  >
                    <XIcon className="size-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </ScrollArea>

      <footer className="border-t border-border p-4">
        <Button
          size="lg"
          className="w-full"
          disabled={plannedTasks.length === 0 || disabled}
          onClick={onStart}
        >
          <TargetIcon className="size-4" />
          Start focus · {plannedTasks.length || 0}
        </Button>
        <p className="mt-2 text-center text-caption text-ink-muted">
          <Kbd>Esc</Kbd> to cancel
        </p>
      </footer>
    </aside>
  );
}
