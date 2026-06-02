import type { ListTasksQuery } from "@/lib/validations/task";

export type TaskQueryOptions = Partial<
  Pick<
    ListTasksQuery,
    | "labelIds"
    | "priorities"
    | "energy"
    | "search"
    | "sortBy"
    | "sortOrder"
    | "dueAfter"
    | "dueBefore"
    | "deadlineAfter"
    | "deadlineBefore"
    | "savedFilterId"
  >
>;

export function appendTaskQueryOptions(
  params: URLSearchParams,
  options?: TaskQueryOptions,
) {
  if (!options) return params;

  if (options.labelIds?.length) {
    params.set("labelIds", options.labelIds.join(","));
  }
  if (options.priorities?.length) {
    params.set("priorities", options.priorities.join(","));
  }
  if (options.energy) params.set("energy", options.energy);
  if (options.search) params.set("search", options.search);
  if (options.sortBy) params.set("sortBy", options.sortBy);
  if (options.sortOrder) params.set("sortOrder", options.sortOrder);
  if (options.dueAfter) params.set("dueAfter", options.dueAfter);
  if (options.dueBefore) params.set("dueBefore", options.dueBefore);
  if (options.deadlineAfter) params.set("deadlineAfter", options.deadlineAfter);
  if (options.deadlineBefore) params.set("deadlineBefore", options.deadlineBefore);
  if (options.savedFilterId) params.set("savedFilterId", options.savedFilterId);

  return params;
}
