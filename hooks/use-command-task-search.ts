"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { searchTasksRequest } from "@/lib/tasks/api-client";

function useDebouncedValue(value: string, delayMs: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function useCommandTaskSearch(
  workspaceId: string | null,
  query: string,
  enabled: boolean,
) {
  const debounced = useDebouncedValue(query.trim(), 180);
  const shouldSearch = enabled && !!workspaceId && debounced.length >= 2;

  return useQuery({
    queryKey: ["command-task-search", workspaceId, debounced],
    queryFn: () => searchTasksRequest(workspaceId!, debounced),
    enabled: shouldSearch,
    staleTime: 30_000,
  });
}
