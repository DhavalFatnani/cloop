import { toast } from "sonner";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";

/** Shows offline-queued as info; real failures as error. Returns true if queued offline. */
export function notifyMutationError(
  error: unknown,
  fallback: string,
  offlineMessage?: string,
): boolean {
  if (isOfflineQueuedError(error)) {
    toast.message(
      offlineMessage ?? "Saved offline — will sync when you reconnect.",
    );
    return true;
  }
  toast.error(error instanceof Error ? error.message : fallback);
  return false;
}
