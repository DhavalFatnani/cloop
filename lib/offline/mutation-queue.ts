const STORAGE_KEY = "cloop-offline-mutations";
const ID_MAP_STORAGE_KEY = "cloop-offline-id-map";
const PROFILE_PATCH_URL = "/api/profile";
const OPTIMISTIC_PREFIX = "optimistic-";

export const MUTATION_QUEUE_CHANGE_EVENT = "cloop-mutation-queue-change";
export const OFFLINE_ID_REMAP_EVENT = "cloop-offline-id-remap";

function notifyQueueChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(MUTATION_QUEUE_CHANGE_EVENT));
}

export type QueuedMutation = {
  id: string;
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  url: string;
  body?: string;
  createdAt: number;
  /** Client-side temp id for a resource created offline (links POST to later mutations). */
  clientId?: string;
};

export class OfflineQueuedError extends Error {
  readonly queued = true;

  constructor() {
    super("You are offline. Changes will sync when you reconnect.");
    this.name = "OfflineQueuedError";
  }
}

export function createOptimisticId(): string {
  return `${OPTIMISTIC_PREFIX}${crypto.randomUUID()}`;
}

export function isOptimisticId(id: string): boolean {
  return id.startsWith(OPTIMISTIC_PREFIX);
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
  if (queue.length === 0) {
    localStorage.removeItem(ID_MAP_STORAGE_KEY);
  }
}

function readIdMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(ID_MAP_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeIdMap(map: Record<string, string>) {
  if (typeof window === "undefined") return;
  if (Object.keys(map).length === 0) {
    localStorage.removeItem(ID_MAP_STORAGE_KEY);
    return;
  }
  localStorage.setItem(ID_MAP_STORAGE_KEY, JSON.stringify(map));
}

function extractOptimisticIdFromUrl(url: string): string | null {
  for (const segment of url.split("/")) {
    if (isOptimisticId(segment)) return segment;
  }
  return null;
}

function createUrlForOptimisticDelete(deleteUrl: string): string | null {
  const optimisticId = extractOptimisticIdFromUrl(deleteUrl);
  if (!optimisticId) return null;
  return deleteUrl.replace(`/${optimisticId}`, "").replace(/\/$/, "") || null;
}

/** Pair legacy queued POSTs with DELETEs that reference optimistic ids. */
function enrichQueueWithClientIds(queue: QueuedMutation[]): QueuedMutation[] {
  const assignedPostIds = new Set<string>();
  const postIdsByCreateUrl = new Map<string, string[]>();

  for (const item of queue) {
    if (item.method !== "POST" || item.clientId) continue;
    const posts = postIdsByCreateUrl.get(item.url) ?? [];
    posts.push(item.id);
    postIdsByCreateUrl.set(item.url, posts);
  }

  const postIdToClientId = new Map<string, string>();

  for (const item of queue) {
    if (item.method !== "DELETE") continue;
    const optimisticId = extractOptimisticIdFromUrl(item.url);
    if (!optimisticId) continue;

    const createUrl = createUrlForOptimisticDelete(item.url);
    if (!createUrl) continue;

    const candidatePostIds = postIdsByCreateUrl.get(createUrl) ?? [];
    const postId = candidatePostIds.find((id) => !assignedPostIds.has(id));
    if (!postId) continue;

    assignedPostIds.add(postId);
    postIdToClientId.set(postId, optimisticId);
  }

  if (postIdToClientId.size === 0) return queue;

  return queue.map((item) => {
    const clientId = postIdToClientId.get(item.id);
    return clientId ? { ...item, clientId } : item;
  });
}

/** Drop create + all follow-up mutations for entities deleted before first sync. */
function compactQueue(queue: QueuedMutation[]): QueuedMutation[] {
  const enriched = enrichQueueWithClientIds(queue);
  const cancelledClientIds = new Set<string>();

  for (const item of enriched) {
    if (item.method !== "DELETE") continue;
    const optimisticId = extractOptimisticIdFromUrl(item.url);
    if (!optimisticId) continue;

    const hasPendingCreate = enriched.some(
      (candidate) =>
        candidate.method === "POST" && candidate.clientId === optimisticId,
    );
    if (hasPendingCreate) {
      cancelledClientIds.add(optimisticId);
    }
  }

  if (cancelledClientIds.size === 0) return enriched;

  return enriched.filter((item) => {
    if (item.clientId && cancelledClientIds.has(item.clientId)) return false;
    const urlId = extractOptimisticIdFromUrl(item.url);
    if (urlId && cancelledClientIds.has(urlId)) return false;
    if (item.body) {
      for (const clientId of cancelledClientIds) {
        if (item.body.includes(clientId)) return false;
      }
    }
    return true;
  });
}

function resolveMutationUrl(
  url: string,
  idMap: Record<string, string>,
): string {
  let resolved = url;
  for (const [clientId, serverId] of Object.entries(idMap)) {
    resolved = resolved.replaceAll(clientId, serverId);
  }
  return resolved;
}

function rewriteBodyClientIds(
  body: string | undefined,
  idMap: Record<string, string>,
): string | undefined {
  if (!body) return body;
  let rewritten = body;
  for (const [clientId, serverId] of Object.entries(idMap)) {
    rewritten = rewritten.replaceAll(clientId, serverId);
  }
  return rewritten;
}

function parseCreatedEntityId(
  responseJson: unknown,
): string | null {
  if (!responseJson || typeof responseJson !== "object") return null;
  const data = responseJson as Record<string, unknown>;
  for (const key of [
    "project",
    "task",
    "label",
    "section",
    "workspace",
    "filter",
    "reminder",
  ]) {
    const entity = data[key];
    if (
      entity &&
      typeof entity === "object" &&
      "id" in entity &&
      typeof (entity as { id: unknown }).id === "string"
    ) {
      return (entity as { id: string }).id;
    }
  }
  return null;
}

function mergePatchBody(existingBody: string, incomingBody: string): string {
  try {
    const existing = JSON.parse(existingBody) as Record<string, unknown>;
    const incoming = JSON.parse(incomingBody) as Record<string, unknown>;
    return JSON.stringify({ ...existing, ...incoming });
  } catch {
    return incomingBody;
  }
}

function appendToQueue(entry: Omit<QueuedMutation, "id" | "createdAt">): QueuedMutation {
  const queue = readQueue();
  const newEntry: QueuedMutation = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  };

  if (entry.method === "PATCH" && entry.url === PROFILE_PATCH_URL && entry.body) {
    const index = queue.findIndex(
      (item) => item.method === "PATCH" && item.url === PROFILE_PATCH_URL,
    );
    if (index >= 0) {
      const merged: QueuedMutation = {
        ...queue[index],
        body: mergePatchBody(queue[index].body ?? "{}", entry.body),
        createdAt: Date.now(),
      };
      queue[index] = merged;
      writeQueue(queue);
      notifyQueueChange();
      return merged;
    }
  }

  queue.push(newEntry);
  writeQueue(queue);
  notifyQueueChange();
  return newEntry;
}

export function getQueuedMutationCount(): number {
  return readQueue().length;
}

export function hasPendingProfileSettingsSync(): boolean {
  return readQueue().some(
    (item) => item.method === "PATCH" && item.url === PROFILE_PATCH_URL,
  );
}

export function enqueueMutation(
  mutation: Omit<QueuedMutation, "id" | "createdAt">,
): QueuedMutation {
  return appendToQueue(mutation);
}

function isOfflineOrNetworkFailure(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  return error instanceof TypeError;
}

function prepareQueueForFlush(): QueuedMutation[] {
  const compacted = compactQueue(readQueue());
  if (compacted.length !== readQueue().length) {
    writeQueue(compacted);
    notifyQueueChange();
  }
  return compacted;
}

export async function flushMutationQueue(): Promise<{
  flushed: number;
  failed: number;
  remappedIds: Record<string, string>;
}> {
  let flushed = 0;
  let failed = 0;
  let idMap = readIdMap();
  const remappedIds: Record<string, string> = {};

  while (true) {
    const queue = prepareQueueForFlush();
    if (queue.length === 0) break;

    const item = queue[0];
    const url = resolveMutationUrl(item.url, idMap);
    const body = rewriteBodyClientIds(item.body, idMap);
    const unresolvedOptimisticId = extractOptimisticIdFromUrl(url);

    // Entity was never synced (or create+delete cancelled locally) — skip safely.
    if (unresolvedOptimisticId && item.method !== "POST") {
      flushed += 1;
      writeQueue(queue.slice(1));
      notifyQueueChange();
      continue;
    }

    try {
      const response = await fetch(url, {
        method: item.method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body,
      });

      if (!response.ok) {
        if (item.method === "DELETE" && response.status === 404) {
          flushed += 1;
          writeQueue(queue.slice(1));
          notifyQueueChange();
          continue;
        }
        failed += 1;
        break;
      }

      if (item.method === "POST" && item.clientId) {
        try {
          const responseJson = (await response.clone().json()) as unknown;
          const serverId = parseCreatedEntityId(responseJson);
          if (serverId) {
            idMap = { ...idMap, [item.clientId]: serverId };
            remappedIds[item.clientId] = serverId;
            writeIdMap(idMap);
          }
        } catch {
          // Response wasn't JSON — still count as flushed.
        }
      }

      flushed += 1;
      writeQueue(queue.slice(1));
      notifyQueueChange();
    } catch {
      failed += 1;
      break;
    }
  }

  return { flushed, failed, remappedIds };
}

function mutationBodyString(body: BodyInit | null | undefined): string | undefined {
  if (body == null) return undefined;
  if (typeof body === "string") return body;
  return undefined;
}

function queueOfflineMutation(
  url: string,
  method: string,
  body: BodyInit | null | undefined,
  clientId?: string,
): never {
  const bodyString = mutationBodyString(body);
  if (body != null && bodyString === undefined) {
    throw new Error("This action cannot be queued offline.");
  }
  enqueueMutation({
    method: method as QueuedMutation["method"],
    url,
    body: bodyString,
    clientId,
  });
  throw new OfflineQueuedError();
}

export async function fetchWithOfflineQueue(
  url: string,
  init: RequestInit & { queueWhenOffline?: boolean; clientId?: string } = {},
): Promise<Response> {
  const { queueWhenOffline = true, clientId, ...requestInit } = init;
  const method = (requestInit.method ?? "GET").toUpperCase();
  const isMutation = method !== "GET" && method !== "HEAD";

  if (
    queueWhenOffline &&
    isMutation &&
    typeof navigator !== "undefined" &&
    !navigator.onLine
  ) {
    queueOfflineMutation(url, method, requestInit.body ?? null, clientId);
  }

  try {
    return await fetch(url, requestInit);
  } catch (error) {
    if (queueWhenOffline && isMutation && isOfflineOrNetworkFailure(error)) {
      queueOfflineMutation(url, method, requestInit.body ?? null, clientId);
    }
    throw error;
  }
}
