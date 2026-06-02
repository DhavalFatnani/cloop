"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useProjects } from "@/hooks/use-projects";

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

function taskRows(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("[data-task-row]")];
}

/** Optional vim-style navigation: j/k between task rows, g-prefix route jumps. */
export function useVimNavigation() {
  const router = useRouter();
  const { tree } = useProjects();
  const pendingGRef = useRef(false);
  const gTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function clearPendingG() {
      pendingGRef.current = false;
      if (gTimeoutRef.current) {
        clearTimeout(gTimeoutRef.current);
        gTimeoutRef.current = null;
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      if (pendingGRef.current) {
        const key = event.key.toLowerCase();
        clearPendingG();

        if (key === "i") {
          event.preventDefault();
          router.push("/inbox");
          return;
        }
        if (key === "t") {
          event.preventDefault();
          router.push("/today");
          return;
        }
        if (key === "u") {
          event.preventDefault();
          router.push("/upcoming");
          return;
        }
        if (key === "p") {
          event.preventDefault();
          const first = tree[0];
          if (first) router.push(`/projects/${first.id}`);
          return;
        }
        return;
      }

      if (event.key === "g") {
        pendingGRef.current = true;
        gTimeoutRef.current = setTimeout(clearPendingG, 1000);
        return;
      }

      if (event.key !== "j" && event.key !== "k") return;

      const rows = taskRows();
      if (rows.length === 0) return;

      const active = document.activeElement;
      let currentIndex = rows.findIndex(
        (row) => row === active || row.contains(active),
      );
      if (currentIndex < 0) currentIndex = event.key === "j" ? -1 : rows.length;

      const nextIndex =
        event.key === "j"
          ? Math.min(currentIndex + 1, rows.length - 1)
          : Math.max(currentIndex - 1, 0);

      if (nextIndex !== currentIndex) {
        event.preventDefault();
        rows[nextIndex]?.focus({ preventScroll: false });
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearPendingG();
    };
  }, [router, tree]);
}
