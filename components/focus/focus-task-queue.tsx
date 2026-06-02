"use client";

import {
  CheckCircle2Icon,
  CircleDashedIcon,
  CircleIcon,
  SkipForwardIcon,
} from "lucide-react";
import type { PlannedTask } from "@/lib/focus/types";
import { cn } from "@/lib/utils";

export function FocusTaskQueue({
  tasks,
  activeIndex,
  onSelect,
}: {
  tasks: PlannedTask[];
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <ul className="space-y-1">
      {tasks.map((task, index) => {
        const isActive = index === activeIndex && task.status === "pending";
        return (
          <li key={task.id}>
            <button
              type="button"
              onClick={() => onSelect(index)}
              disabled={task.status !== "pending"}
              className={cn(
                "flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left transition-[color,background-color,border-color,box-shadow]",
                isActive
                  ? "border-accent/40 bg-accent-subtle/70 shadow-sm"
                  : "border-transparent bg-surface/40 hover:bg-surface/70",
                task.status !== "pending" && "opacity-70",
              )}
            >
              {task.status === "completed" ? (
                <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-accent" />
              ) : task.status === "skipped" ? (
                <SkipForwardIcon className="mt-0.5 size-4 shrink-0 text-ink-muted" />
              ) : isActive ? (
                <CircleDashedIcon className="mt-0.5 size-4 shrink-0 animate-pulse text-accent" />
              ) : (
                <CircleIcon className="mt-0.5 size-4 shrink-0 text-ink-muted" />
              )}
              <span
                className={cn(
                  "text-small leading-snug",
                  task.status === "completed" && "text-ink-muted line-through",
                  task.status === "skipped" && "text-ink-muted",
                )}
              >
                {task.title}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
