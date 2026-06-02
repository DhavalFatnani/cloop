"use client";

import type { Project, Section } from "@/lib/db";
import { FocusPickRow } from "@/components/focus/focus-pick-row";
import {
  getTaskLocationLabel,
  getTaskProject,
} from "@/lib/focus/task-location";
import type { TaskWithLabels } from "@/lib/task-types";

type FocusTaskListViewProps = {
  tasks: TaskWithLabels[];
  projectMap: Map<string, Project>;
  sectionsByProjectId: Map<string, Section[]>;
  selectedIds: Set<string>;
  onToggle: (task: TaskWithLabels) => void;
};

export function FocusTaskListView({
  tasks,
  projectMap,
  sectionsByProjectId,
  selectedIds,
  onToggle,
}: FocusTaskListViewProps) {
  if (tasks.length === 0) {
    return (
      <p className="py-12 text-center text-small text-ink-muted">
        No tasks match your filters.
      </p>
    );
  }

  return (
    <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border bg-surface">
      {tasks.map((task) => (
        <FocusPickRow
          key={task.id}
          task={task}
          selected={selectedIds.has(task.id)}
          onToggle={() => onToggle(task)}
          locationLabel={getTaskLocationLabel(
            task,
            projectMap,
            sectionsByProjectId,
          )}
          project={getTaskProject(task, projectMap)}
        />
      ))}
    </div>
  );
}
