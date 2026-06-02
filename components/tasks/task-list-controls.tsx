"use client";

import { PriorityChip } from "@/components/ui/chip";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectValueLabel } from "@/components/ui/select-value-label";
import { SORT_BY_LABELS, SORT_ORDER_LABELS } from "@/lib/ui/select-labels";
import { cn } from "@/lib/utils";

const PRIORITIES = [1, 2, 3, 4] as const;

export function TaskListControls({
  priorities,
  onPrioritiesChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderChange,
  className,
}: {
  priorities: number[];
  onPrioritiesChange: (priorities: number[]) => void;
  sortBy: "position" | "dueDate" | "priority" | "createdAt";
  onSortByChange: (value: "position" | "dueDate" | "priority" | "createdAt") => void;
  sortOrder: "asc" | "desc";
  onSortOrderChange: (value: "asc" | "desc") => void;
  className?: string;
}) {
  function togglePriority(priority: number) {
    if (priorities.includes(priority)) {
      onPrioritiesChange(priorities.filter((item) => item !== priority));
    } else {
      onPrioritiesChange([...priorities, priority].sort());
    }
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <Label className="text-caption text-ink-muted">Priority</Label>
        <div className="flex flex-wrap gap-1">
          {PRIORITIES.map((priority) => {
            const selected = priorities.includes(priority);
            return (
              <button
                key={priority}
                type="button"
                onClick={() => togglePriority(priority)}
                className={cn(
                  "rounded-full transition-opacity",
                  !selected && "opacity-40 hover:opacity-70",
                )}
              >
                <PriorityChip priority={priority} size="sm" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Label className="text-caption text-ink-muted">Sort</Label>
        <Select
          value={sortBy}
          onValueChange={(value) => {
            if (value) {
              onSortByChange(
                value as "position" | "dueDate" | "priority" | "createdAt",
              );
            }
          }}
        >
          <SelectTrigger className="h-8 w-[8.5rem] bg-paper">
            <SelectValue>
              <SelectValueLabel value={sortBy} labels={SORT_BY_LABELS} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="position">Manual</SelectItem>
            <SelectItem value="dueDate">Due date</SelectItem>
            <SelectItem value="priority">Priority</SelectItem>
            <SelectItem value="createdAt">Created</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={sortOrder}
          onValueChange={(value) => {
            if (value) onSortOrderChange(value as "asc" | "desc");
          }}
        >
          <SelectTrigger className="h-8 w-[6.5rem] bg-paper">
            <SelectValue>
              <SelectValueLabel value={sortOrder} labels={SORT_ORDER_LABELS} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="asc">Ascending</SelectItem>
            <SelectItem value="desc">Descending</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
