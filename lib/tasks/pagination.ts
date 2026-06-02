/**
 * Pure pagination helpers for task queries. Kept free of DB imports so they can
 * be unit-tested in isolation.
 */

/**
 * Safety cap so a list query is never unbounded. Set high enough that normal
 * task lists (rendered via the virtualizer) are never truncated; callers that
 * want true pagination can pass an explicit `limit`/`offset`.
 */
export const MAX_TASK_LIMIT = 1000;

/** Clamp a requested page size into [1, MAX_TASK_LIMIT], defaulting to the cap. */
export function resolveTaskLimit(limit?: number): number {
  if (limit === undefined || Number.isNaN(limit)) return MAX_TASK_LIMIT;
  return Math.min(Math.max(1, Math.floor(limit)), MAX_TASK_LIMIT);
}

/** Clamp a requested offset to a non-negative integer. */
export function resolveTaskOffset(offset?: number): number {
  if (offset === undefined || Number.isNaN(offset) || offset < 0) return 0;
  return Math.floor(offset);
}
