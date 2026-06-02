"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { profileSettingsQueryKey } from "@/components/providers/profile-settings-hydrator";
import { workspacesQueryKey } from "@/hooks/use-workspaces";
import {
  flushMutationQueue,
  getQueuedMutationCount,
  MUTATION_QUEUE_CHANGE_EVENT,
  OFFLINE_ID_REMAP_EVENT,
} from "@/lib/offline/mutation-queue";

async function syncOfflineQueue(
  queryClient: ReturnType<typeof useQueryClient>,
): Promise<void> {
  const pending = getQueuedMutationCount();
  if (pending === 0) return;

  const { flushed, failed, remappedIds } = await flushMutationQueue();

  if (Object.keys(remappedIds).length > 0) {
    window.dispatchEvent(
      new CustomEvent(OFFLINE_ID_REMAP_EVENT, { detail: remappedIds }),
    );
  }

  if (flushed > 0) {
    toast.success(
      flushed === 1
        ? "Synced 1 offline change"
        : `Synced ${flushed} offline changes`,
    );
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["tasks"] }),
      queryClient.invalidateQueries({ queryKey: profileSettingsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: workspacesQueryKey }),
      queryClient.invalidateQueries({ queryKey: ["projects"] }),
      queryClient.invalidateQueries({ queryKey: ["labels"] }),
      queryClient.invalidateQueries({ queryKey: ["sections"] }),
      queryClient.invalidateQueries({ queryKey: ["saved-filters"] }),
      queryClient.invalidateQueries({ queryKey: ["reminders"] }),
    ]);
  }

  if (failed > 0 && flushed === 0) {
    toast.error("Some offline changes could not sync yet");
  }
}

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);

  const refreshQueuedCount = useCallback(() => {
    setQueuedCount(getQueuedMutationCount());
  }, []);

  useEffect(() => {
    setMounted(true);
    setOnline(navigator.onLine);
    refreshQueuedCount();

    async function handleOnline() {
      setOnline(true);
      await syncOfflineQueue(queryClient);
      refreshQueuedCount();
    }

    function handleOffline() {
      setOnline(false);
      toast.message("You are offline — changes will sync when you reconnect");
    }

    function handleQueueChange() {
      refreshQueuedCount();
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener(MUTATION_QUEUE_CHANGE_EVENT, handleQueueChange);

    if (navigator.onLine) {
      void syncOfflineQueue(queryClient).finally(refreshQueuedCount);
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener(MUTATION_QUEUE_CHANGE_EVENT, handleQueueChange);
    };
  }, [queryClient, refreshQueuedCount]);

  return (
    <>
      {mounted && !online ? (
        <div
          className="fixed inset-x-0 top-0 z-[200] bg-warning/90 px-3 py-1 text-center text-caption font-medium text-warning-foreground"
          role="status"
        >
          Offline — edits queue locally until you reconnect
          {queuedCount > 0
            ? ` (${queuedCount} pending ${queuedCount === 1 ? "change" : "changes"})`
            : ""}
        </div>
      ) : null}
      {children}
    </>
  );
}
