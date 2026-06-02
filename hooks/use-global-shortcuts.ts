"use client";

import { useEffect } from "react";
import { openKeyboardShortcutsDialog } from "@/stores/shortcuts-dialog-store";

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

/** Shift+/ on US keyboards — also accept explicit "?" for other layouts */
export function isKeyboardShortcutsKey(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey) return false;
  if (event.key === "?") return true;
  if (event.shiftKey && (event.code === "Slash" || event.key === "/")) {
    return true;
  }
  return false;
}

export function useGlobalShortcuts() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!isKeyboardShortcutsKey(event)) return;
      if (isEditableTarget(event.target)) return;

      event.preventDefault();
      event.stopPropagation();
      openKeyboardShortcutsDialog();
    }

    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, []);
}
