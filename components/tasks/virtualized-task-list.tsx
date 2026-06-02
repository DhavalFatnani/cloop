"use client";

import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { TaskWithLabels } from "@/lib/task-types";
import { cn } from "@/lib/utils";

const VIRTUALIZE_THRESHOLD = 40;
const ROW_ESTIMATE = 56;

type VirtualizedTaskListProps = {
  tasks: TaskWithLabels[];
  /** Render a single row. The wrapper supplies the key, so renderRow need not. */
  renderRow: (task: TaskWithLabels) => React.ReactNode;
  /** Virtualize only once the list reaches this length. */
  threshold?: number;
  estimateSize?: number;
  className?: string;
};

/**
 * Windowed task list. Below `threshold` it renders a plain stacked list (cheap,
 * keeps layout simple); at or above it switches to a measured virtualizer so
 * only the visible rows mount. Intended for NON-draggable lists — dnd-kit's
 * sortable context needs all items mounted, so draggable lists use plain maps.
 */
export function VirtualizedTaskList({
  tasks,
  renderRow,
  threshold = VIRTUALIZE_THRESHOLD,
  estimateSize = ROW_ESTIMATE,
  className,
}: VirtualizedTaskListProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const shouldVirtualize = tasks.length >= threshold;

  const virtualizer = useVirtualizer({
    count: tasks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => estimateSize,
    overscan: 8,
    enabled: shouldVirtualize,
  });

  if (!shouldVirtualize) {
    return (
      <div className={cn("space-y-0.5", className)}>
        {tasks.map((task) => (
          <div key={task.id}>{renderRow(task)}</div>
        ))}
      </div>
    );
  }

  const items = virtualizer.getVirtualItems();

  return (
    <div
      ref={parentRef}
      className={cn("max-h-[min(70vh,720px)] overflow-y-auto", className)}
    >
      <div
        className="relative w-full"
        style={{ height: `${virtualizer.getTotalSize()}px` }}
      >
        {items.map((item) => {
          const task = tasks[item.index];
          return (
            <div
              key={task.id}
              data-index={item.index}
              ref={virtualizer.measureElement}
              className="absolute top-0 left-0 w-full"
              style={{ transform: `translateY(${item.start}px)` }}
            >
              {renderRow(task)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
