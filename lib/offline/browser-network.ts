export function isBrowserOffline(): boolean {
  return typeof navigator !== "undefined" && !navigator.onLine;
}

/** Skip API reads for client-only ids while offline — data comes from the local cache. */
export function shouldFetchOnlineResource(resourceId: string | null): boolean {
  if (!resourceId) return false;
  if (isBrowserOffline() && resourceId.startsWith("optimistic-")) return false;
  return true;
}
