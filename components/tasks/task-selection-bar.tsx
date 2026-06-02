"use client";

import { CheckIcon, XIcon } from "lucide-react";
import { unlockCelebrationAudio } from "@/lib/celebrate/sound";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

type TaskSelectionBarProps = {
  selectedCount: number;
  totalSelectable: number;
  onSelectAll: () => void;
  onClear: () => void;
  onComplete: () => void;
  onDelete?: () => void;
  isBusy?: boolean;
  className?: string;
};

export function TaskSelectionBar({
  selectedCount,
  totalSelectable,
  onSelectAll,
  onClear,
  onComplete,
  onDelete,
  isBusy,
  className,
}: TaskSelectionBarProps) {
  if (selectedCount === 0) return null;

  const allSelected = selectedCount >= totalSelectable && totalSelectable > 0;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent-subtle px-3 py-2",
        className,
      )}
      role="toolbar"
      aria-label="Task selection actions"
    >
      <div className="flex items-center gap-2">
        <span className="text-small font-medium text-ink">
          {selectedCount} selected
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-caption"
          onClick={allSelected ? onClear : onSelectAll}
          disabled={isBusy || totalSelectable === 0}
        >
          {allSelected ? "Deselect all" : "Select all"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-caption"
          onClick={onClear}
          disabled={isBusy}
        >
          <XIcon className="size-3.5" />
          Clear
          <Kbd className="ml-1">Esc</Kbd>
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={() => {
            void unlockCelebrationAudio();
            onComplete();
          }}
          disabled={isBusy}
        >
          <CheckIcon className="size-4" />
          Complete
        </Button>
        {onDelete ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onDelete}
            disabled={isBusy}
          >
            Delete
          </Button>
        ) : null}
      </div>
    </div>
  );
}
