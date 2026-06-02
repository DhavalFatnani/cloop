"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  getClientSchedulingParams,
  todayTasksQueryKey,
  upcomingTasksQueryKey,
} from "@/lib/scheduling/client";
import { fetchInboxTasks } from "@/lib/tasks/api-client";
import { inboxTasksQueryKey } from "@/hooks/use-tasks";

async function fetchUpcoming(workspaceId: string) {
  const { asOf, tzOffset } = getClientSchedulingParams();
  const params = new URLSearchParams({
    workspaceId,
    asOf,
    tzOffset: String(tzOffset),
  });
  const response = await fetch(`/api/tasks/upcoming?${params}`);
  if (!response.ok) throw new Error("Failed to prefetch upcoming");
  return response.json();
}

async function fetchToday(workspaceId: string) {
  const { asOf, tzOffset } = getClientSchedulingParams();
  const params = new URLSearchParams({
    workspaceId,
    asOf,
    tzOffset: String(tzOffset),
  });
  const response = await fetch(`/api/tasks/today?${params}`);
  if (!response.ok) throw new Error("Failed to prefetch today");
  return response.json();
}

export function useNavPrefetch(workspaceId: string | null) {
  const queryClient = useQueryClient();

  function prefetchInbox() {
    if (!workspaceId) return;
    void queryClient.prefetchQuery({
      queryKey: inboxTasksQueryKey(workspaceId, false),
      queryFn: () => fetchInboxTasks(workspaceId, false),
      staleTime: 60_000,
    });
  }

  function prefetchToday() {
    if (!workspaceId) return;
    const { asOf, tzOffset } = getClientSchedulingParams();
    void queryClient.prefetchQuery({
      queryKey: todayTasksQueryKey(workspaceId, asOf, tzOffset),
      queryFn: () => fetchToday(workspaceId),
      staleTime: 60_000,
    });
  }

  function prefetchUpcoming() {
    if (!workspaceId) return;
    const { asOf, tzOffset } = getClientSchedulingParams();
    void queryClient.prefetchQuery({
      queryKey: upcomingTasksQueryKey(workspaceId, asOf, tzOffset),
      queryFn: () => fetchUpcoming(workspaceId),
      staleTime: 60_000,
    });
  }

  return { prefetchInbox, prefetchToday, prefetchUpcoming };
}
