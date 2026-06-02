"use client";

import { RepeatIcon } from "lucide-react";
import { ProjectIcon } from "@/components/app/project-icon";
import { Chip, EnergyChip, PriorityChip } from "@/components/ui/chip";
import type { Project } from "@/lib/db";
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

export type FocusPickRowProps = {
  task: TaskWithLabels;
  selected: boolean;
  onToggle: () => void;
  locationLabel?: string | null;
  project?: Pick<Project, "name" | "icon" | "color"> | null;
  className?: string;
};

export function FocusPickRow({
  task,
  selected,
  onToggle,
  locationLabel,
  project,
  className,
}: FocusPickRowProps) {
  const stateFlags = getTaskStateFlags(task);
  const dueLabel = formatDueDate(task.dueDate, task.dueHasTime);
  const deadlineLabel = formatDeadline(task.deadline);
  const durationLabel = formatEstimatedMinutes(task.estimatedMinutes);
  const dueTone = getDueChipTone(stateFlags);

  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "group flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
        selected
          ? "border-accent/50 bg-accent-subtle/60 ring-1 ring-accent/20"
          : "border-transparent hover:border-border hover:bg-surface/80",
        stateFlags.overdue &&
          !selected &&
          "border-danger/15 bg-danger/5 hover:border-danger/25",
        className,
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded border text-[10px] transition-colors",
          selected
            ? "border-accent bg-accent text-accent-foreground"
            : "border-border bg-paper text-transparent group-hover:border-accent/40",
        )}
      >
        ✓
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <span className="min-w-0 flex-1 text-body text-ink">{task.title}</span>
          {durationLabel ? (
            <span className="shrink-0 text-caption tabular-nums text-ink-muted">
              {durationLabel}
            </span>
          ) : null}
        </div>

        {(locationLabel || project) && (
          <div className="mt-1 flex items-center gap-1.5 text-caption text-ink-muted">
            {project ? (
              <ProjectIcon
                icon={project.icon}
                color={project.color}
                className="size-4"
              />
            ) : null}
            <span className="truncate">{locationLabel}</span>
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {task.priority < 4 ? (
            <PriorityChip priority={task.priority as 1 | 2 | 3 | 4} size="sm" />
          ) : null}
          {dueLabel ? (
            <Chip size="sm" tone={dueTone} variant="soft">
              {dueLabel}
            </Chip>
          ) : null}
          {deadlineLabel ? (
            <Chip
              size="sm"
              tone={stateFlags.deadlineOverdue ? "danger" : "warning"}
              variant="soft"
            >
              {deadlineLabel}
            </Chip>
          ) : null}
          {task.energy ? <EnergyChip energy={task.energy} size="sm" /> : null}
          {stateFlags.recurring ? (
            <Chip size="sm" variant="outline" className="gap-1">
              <RepeatIcon className="size-3" strokeWidth={1.5} />
              Repeats
            </Chip>
          ) : null}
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
    </button>
  );
}
