const STORAGE_KEY = "cloop-offline-mutations";

export type QueuedMutation = {
  id: string;
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  url: string;
  body?: string;
  createdAt: number;
};

export class OfflineQueuedError extends Error {
  readonly queued = true;

  constructor() {
    super("You are offline. Changes will sync when you reconnect.");
    this.name = "OfflineQueuedError";
  }
}

/**
 * True when a mutation failed only because it was queued for offline sync.
 * Callers should NOT roll back optimistic updates in this case — the change is
 * persisted locally and will be replayed on reconnect.
 */
export function isOfflineQueuedError(error: unknown): boolean {
  return (
    error instanceof OfflineQueuedError ||
    (typeof error === "object" &&
      error !== null &&
      (error as { queued?: boolean }).queued === true)
  );
}

function readQueue(): QueuedMutation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QueuedMutation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedMutation[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
}

export function getQueuedMutationCount(): number {
  return readQueue().length;
}

export function enqueueMutation(
  mutation: Omit<QueuedMutation, "id" | "createdAt">,
): QueuedMutation {
  const entry: QueuedMutation = {
    ...mutation,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  };
  const queue = readQueue();
  queue.push(entry);
  writeQueue(queue);
  return entry;
}

export async function flushMutationQueue(): Promise<{
  flushed: number;
  failed: number;
}> {
  const queue = readQueue();
  if (queue.length === 0) return { flushed: 0, failed: 0 };

  let flushed = 0;
  let failed = 0;
  const remaining: QueuedMutation[] = [];

  for (const item of queue) {
    try {
      const response = await fetch(item.url, {
        method: item.method,
        headers: item.body ? { "Content-Type": "application/json" } : undefined,
        body: item.body,
      });
      if (!response.ok) {
        failed += 1;
        remaining.push(item);
      } else {
        flushed += 1;
      }
    } catch {
      failed += 1;
      remaining.push(item);
      break;
    }
  }

  writeQueue(remaining);
  return { flushed, failed };
}

export async function fetchWithOfflineQueue(
  url: string,
  init: RequestInit & { queueWhenOffline?: boolean } = {},
): Promise<Response> {
  const { queueWhenOffline = true, ...requestInit } = init;
  const method = (requestInit.method ?? "GET").toUpperCase();
  const isMutation = method !== "GET" && method !== "HEAD";

  try {
    return await fetch(url, requestInit);
  } catch (error) {
    if (
      queueWhenOffline &&
      isMutation &&
      typeof navigator !== "undefined" &&
      !navigator.onLine
    ) {
      enqueueMutation({
        method: method as QueuedMutation["method"],
        url,
        body:
          typeof requestInit.body === "string"
            ? requestInit.body
            : requestInit.body
              ? JSON.stringify(requestInit.body)
              : undefined,
      });
      throw new OfflineQueuedError();
    }
    throw error;
  }
}
