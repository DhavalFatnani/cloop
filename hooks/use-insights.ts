"use client";

import { useQuery } from "@tanstack/react-query";
import type { WorkspaceInsights } from "@/lib/tasks/insights";

export function insightsQueryKey(workspaceId: string | null) {
  return ["insights", workspaceId] as const;
}

async function fetchInsights(workspaceId: string): Promise<WorkspaceInsights> {
  const response = await fetch(
    `/api/insights?workspaceId=${encodeURIComponent(workspaceId)}`,
  );
  if (!response.ok) throw new Error("Failed to load insights");
  const data = (await response.json()) as { insights: WorkspaceInsights };
  return data.insights;
}

export function useInsights(workspaceId: string | null) {
  const query = useQuery({
    queryKey: insightsQueryKey(workspaceId),
    queryFn: () => fetchInsights(workspaceId!),
    enabled: !!workspaceId,
    staleTime: 60_000,
  });

  return {
    insights: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
