"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type UseTaskSelectionOptions = {
  orderedIds: string[];
  /** When false, task cannot be added to selection (e.g. already completed). */
  isSelectable?: (taskId: string) => boolean;
};

export function useTaskSelection({
  orderedIds,
  isSelectable = () => true,
}: UseTaskSelectionOptions) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const anchorRef = useRef<string | null>(null);

  const selectionActive = selectedIds.size > 0;

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    anchorRef.current = null;
  }, []);

  // Drop selections for tasks no longer in the list
  useEffect(() => {
    setSelectedIds((current) => {
      const valid = new Set(orderedIds);
      const next = new Set([...current].filter((id) => valid.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [orderedIds]);

  useEffect(() => {
    if (!selectionActive) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // Yield to any open dialog/sheet/command palette so a single Escape
      // doesn't both close the overlay and clear the selection.
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      clearSelection();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectionActive, clearSelection]);

  const isSelected = useCallback(
    (taskId: string) => selectedIds.has(taskId),
    [selectedIds],
  );

  const selectAll = useCallback(() => {
    const next = new Set(
      orderedIds.filter((id) => isSelectable(id)),
    );
    setSelectedIds(next);
    anchorRef.current = orderedIds.find((id) => next.has(id)) ?? null;
  }, [orderedIds, isSelectable]);

  const toggleSelected = useCallback(
    (taskId: string) => {
      if (!isSelectable(taskId)) return;
      setSelectedIds((current) => {
        const next = new Set(current);
        if (next.has(taskId)) next.delete(taskId);
        else next.add(taskId);
        return next;
      });
      anchorRef.current = taskId;
    },
    [isSelectable],
  );

  const handleSelectionClick = useCallback(
    (taskId: string, event: React.MouseEvent): boolean => {
      if (!isSelectable(taskId) && !selectedIds.has(taskId)) {
        return false;
      }

      const meta = event.metaKey || event.ctrlKey;
      const shift = event.shiftKey;

      if (!meta && !shift && !selectionActive) {
        return false;
      }

      event.preventDefault();
      event.stopPropagation();

      if (shift && anchorRef.current) {
        const anchorIdx = orderedIds.indexOf(anchorRef.current);
        const idx = orderedIds.indexOf(taskId);
        if (anchorIdx >= 0 && idx >= 0) {
          const [start, end] =
            anchorIdx < idx ? [anchorIdx, idx] : [idx, anchorIdx];
          setSelectedIds((current) => {
            const next = new Set(current);
            for (let i = start; i <= end; i++) {
              const id = orderedIds[i];
              if (id && isSelectable(id)) next.add(id);
            }
            return next;
          });
        } else {
          toggleSelected(taskId);
        }
      } else if (meta) {
        toggleSelected(taskId);
      } else if (selectionActive) {
        toggleSelected(taskId);
      } else {
        setSelectedIds(new Set([taskId]));
        anchorRef.current = taskId;
      }

      return true;
    },
    [isSelectable, orderedIds, selectionActive, selectedIds, toggleSelected],
  );

  return {
    selectedIds,
    selectedCount: selectedIds.size,
    selectionActive,
    isSelected,
    handleSelectionClick,
    selectAll,
    clearSelection,
    setSelectedIds,
  };
}

export type TaskSelection = ReturnType<typeof useTaskSelection>;
