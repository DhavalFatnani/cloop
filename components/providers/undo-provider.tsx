"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useUndoStore } from "@/stores/undo-store";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

export function UndoProvider({ children }: { children: React.ReactNode }) {
  const undo = useUndoStore((state) => state.undo);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") {
        return;
      }
      if (event.shiftKey || isEditableTarget(event.target)) return;

      event.preventDefault();
      void undo().then((success) => {
        if (success) {
          toast.message("Undone");
        }
      });
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [undo]);

  return children;
}
