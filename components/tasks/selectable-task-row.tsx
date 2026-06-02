"use client";

import type { TaskWithLabels } from "@/lib/task-types";
import type { TaskSelection } from "@/hooks/use-task-selection";
import { SortableTaskRow, TaskRow } from "@/components/tasks/task-row";

type SelectableTaskRowProps = {
  task: TaskWithLabels;
  selection: TaskSelection;
  onComplete: (taskId: string, isCompleted: boolean) => void;
  onTitleChange: (taskId: string, title: string) => void;
  sortable?: boolean;
  sectionId?: string;
};

function selectionProps(taskId: string, selection: TaskSelection) {
  return {
    selected: selection.isSelected(taskId),
    selectionActive: selection.selectionActive,
    onSelectionClick: (event: React.MouseEvent) =>
      selection.handleSelectionClick(taskId, event),
  };
}

export function SelectableTaskRow({
  task,
  selection,
  onComplete,
  onTitleChange,
  sortable,
  sectionId,
}: SelectableTaskRowProps) {
  const shared = {
    task,
    onComplete,
    onTitleChange,
    // Disable layout animation during multi-select so toggling selection on a
    // long list doesn't trigger a measure/animate pass on every row.
    layout: !selection.selectionActive,
    ...selectionProps(task.id, selection),
  };

  if (sortable) {
    return <SortableTaskRow {...shared} sectionId={sectionId} />;
  }

  return <TaskRow {...shared} />;
}
