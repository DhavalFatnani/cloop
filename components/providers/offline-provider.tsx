"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  flushMutationQueue,
  getQueuedMutationCount,
} from "@/lib/offline/mutation-queue";

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setOnline(navigator.onLine);

    async function handleOnline() {
      setOnline(true);
      const pending = getQueuedMutationCount();
      if (pending === 0) return;

      const { flushed, failed } = await flushMutationQueue();
      if (flushed > 0) {
        toast.success(
          flushed === 1
            ? "Synced 1 offline change"
            : `Synced ${flushed} offline changes`,
        );
        void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      }
      if (failed > 0 && flushed === 0) {
        toast.error("Some offline changes could not sync yet");
      }
    }

    function handleOffline() {
      setOnline(false);
      toast.message("You are offline — changes will sync when you reconnect");
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [queryClient]);

  return (
    <>
      {mounted && !online ? (
        <div
          className="fixed inset-x-0 top-0 z-[200] bg-warning/90 px-3 py-1 text-center text-caption font-medium text-warning-foreground"
          role="status"
        >
          Offline — edits queue locally until you reconnect
        </div>
      ) : null}
      {children}
    </>
  );
}
