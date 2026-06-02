import { fetchWithOfflineQueue } from "@/lib/offline/mutation-queue";

type JsonMutateInit = Omit<RequestInit, "body"> & {
  body?: unknown;
  queueWhenOffline?: boolean;
  /** Links an offline POST to later PATCH/DELETE mutations for the same entity. */
  clientId?: string;
};

/** JSON mutation request that queues locally when offline. */
export async function offlineJsonMutate(
  url: string,
  init: JsonMutateInit = {},
): Promise<Response> {
  const { body, headers, queueWhenOffline, clientId, ...rest } = init;
  return fetchWithOfflineQueue(url, {
    ...rest,
    queueWhenOffline,
    clientId,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(headers as Record<string, string> | undefined),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export async function throwIfNotOk(
  response: Response,
  fallback: string,
): Promise<void> {
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? fallback);
  }
}
