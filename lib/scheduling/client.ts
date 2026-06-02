import type { QueryClient } from "@tanstack/react-query";
import { calendarDateKey } from "./dates";

export function getClientSchedulingParams() {
  const tzOffset = new Date().getTimezoneOffset();
  const asOf = calendarDateKey(new Date(), tzOffset);
  return { tzOffset, asOf };
}

export function todayTasksQueryKey(
  workspaceId: string | null,
  asOf: string,
  tzOffset: number,
) {
  return ["tasks", "today", workspaceId, asOf, tzOffset] as const;
}

export function upcomingTasksQueryKey(
  workspaceId: string | null,
  asOf: string,
  tzOffset: number,
) {
  return ["tasks", "upcoming", workspaceId, asOf, tzOffset] as const;
}

export function invalidateScheduledTaskQueries(
  queryClient: QueryClient,
  workspaceId: string,
) {
  const { asOf, tzOffset } = getClientSchedulingParams();
  void queryClient.invalidateQueries({
    queryKey: todayTasksQueryKey(workspaceId, asOf, tzOffset),
  });
  void queryClient.invalidateQueries({
    queryKey: upcomingTasksQueryKey(workspaceId, asOf, tzOffset),
  });
}
