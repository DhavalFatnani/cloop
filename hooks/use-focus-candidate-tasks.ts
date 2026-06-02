"use client";

import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import type { Section } from "@/lib/db";
import {
  buildProjectTaskMap,
  filterFocusLayout,
  flattenFocusLayout,
  type FocusWorkspaceLayout,
} from "@/lib/focus/candidates";
import { getClientSchedulingParams } from "@/lib/scheduling/client";
import {
  fetchInboxTasks,
  fetchOpenTasks,
  openTasksQueryKey,
} from "@/lib/tasks/api-client";
import type {
  TodayTasksResult,
  UpcomingTasksResult,
} from "@/lib/validations/scheduling";
import { sectionsQueryKey } from "@/hooks/use-sections";

async function fetchTodayTasks(
  workspaceId: string,
  asOf: string,
  tzOffset: number,
): Promise<TodayTasksResult> {
  const params = new URLSearchParams({
    workspaceId,
    asOf,
    tzOffset: String(tzOffset),
  });
  const response = await fetch(`/api/tasks/today?${params}`);
  if (!response.ok) throw new Error("Failed to load today tasks");
  return (await response.json()) as TodayTasksResult;
}

async function fetchUpcomingTasks(
  workspaceId: string,
  asOf: string,
  tzOffset: number,
): Promise<UpcomingTasksResult> {
  const params = new URLSearchParams({
    workspaceId,
    asOf,
    tzOffset: String(tzOffset),
  });
  const response = await fetch(`/api/tasks/upcoming?${params}`);
  if (!response.ok) throw new Error("Failed to load upcoming tasks");
  return (await response.json()) as UpcomingTasksResult;
}

async function fetchSections(projectId: string): Promise<Section[]> {
  const response = await fetch(`/api/projects/${projectId}/sections`);
  if (!response.ok) throw new Error("Failed to load sections");
  const data = (await response.json()) as { sections: Section[] };
  return data.sections;
}

export function focusCandidateTasksQueryKey(workspaceId: string | null) {
  return ["focus-candidates", workspaceId] as const;
}

export function useFocusCandidateTasks(workspaceId: string | null) {
  const { asOf, tzOffset } = getClientSchedulingParams();

  const inboxQuery = useQuery({
    queryKey: [...focusCandidateTasksQueryKey(workspaceId), "inbox"],
    queryFn: () => fetchInboxTasks(workspaceId!, false),
    enabled: !!workspaceId,
    staleTime: 30_000,
  });

  const todayQuery = useQuery({
    queryKey: [...focusCandidateTasksQueryKey(workspaceId), "today", asOf, tzOffset],
    queryFn: () => fetchTodayTasks(workspaceId!, asOf, tzOffset),
    enabled: !!workspaceId,
    staleTime: 30_000,
  });

  const upcomingQuery = useQuery({
    queryKey: [
      ...focusCandidateTasksQueryKey(workspaceId),
      "upcoming",
      asOf,
      tzOffset,
    ],
    queryFn: () => fetchUpcomingTasks(workspaceId!, asOf, tzOffset),
    enabled: !!workspaceId,
    staleTime: 30_000,
  });

  const openQuery = useQuery({
    queryKey: openTasksQueryKey(workspaceId),
    queryFn: () => fetchOpenTasks(workspaceId!),
    enabled: !!workspaceId,
    staleTime: 30_000,
  });

  const byProjectId = useMemo(
    () => buildProjectTaskMap(openQuery.data ?? []),
    [openQuery.data],
  );

  const projectIds = useMemo(() => [...byProjectId.keys()], [byProjectId]);

  const sectionQueries = useQueries({
    queries: projectIds.map((projectId) => ({
      queryKey: sectionsQueryKey(projectId),
      queryFn: () => fetchSections(projectId),
      enabled: !!workspaceId,
      staleTime: 60_000,
    })),
  });

  const sectionsByProjectId = useMemo(() => {
    const map = new Map<string, Section[]>();
    projectIds.forEach((projectId, index) => {
      const data = sectionQueries[index]?.data;
      if (data) map.set(projectId, data);
    });
    return map;
  }, [projectIds, sectionQueries]);

  const layout: FocusWorkspaceLayout = useMemo(
    () => ({
      inbox: inboxQuery.data ?? [],
      overdue: todayQuery.data?.overdue ?? [],
      today: todayQuery.data?.today ?? [],
      upcoming: upcomingQuery.data?.days ?? [],
      byProjectId,
    }),
    [
      inboxQuery.data,
      todayQuery.data,
      upcomingQuery.data,
      byProjectId,
    ],
  );

  const allTasks = useMemo(() => flattenFocusLayout(layout), [layout]);

  const isLoading =
    inboxQuery.isLoading ||
    todayQuery.isLoading ||
    upcomingQuery.isLoading ||
    openQuery.isLoading;

  const sectionsLoading = sectionQueries.some((query) => query.isLoading);

  return {
    layout,
    allTasks,
    sectionsByProjectId,
    filterLayout: (search: string) => filterFocusLayout(layout, search),
    isLoading,
    sectionsLoading,
    isReady: !!workspaceId && !isLoading,
  };
}
