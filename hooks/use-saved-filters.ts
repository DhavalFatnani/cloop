"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SavedFilter } from "@/lib/db";
import type {
  CreateSavedFilterInput,
  UpdateSavedFilterInput,
} from "@/lib/validations/saved-filter";

export function savedFiltersQueryKey(workspaceId: string | null) {
  return ["saved-filters", workspaceId] as const;
}

async function fetchSavedFilters(workspaceId: string): Promise<SavedFilter[]> {
  const response = await fetch(
    `/api/saved-filters?workspaceId=${encodeURIComponent(workspaceId)}`,
  );
  if (!response.ok) throw new Error("Failed to load saved filters");
  const data = (await response.json()) as { filters: SavedFilter[] };
  return data.filters;
}

async function createSavedFilterRequest(
  input: CreateSavedFilterInput,
): Promise<SavedFilter> {
  const response = await fetch("/api/saved-filters", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to create saved filter");
  }
  const data = (await response.json()) as { filter: SavedFilter };
  return data.filter;
}

async function updateSavedFilterRequest(
  filterId: string,
  input: UpdateSavedFilterInput,
): Promise<SavedFilter> {
  const response = await fetch(`/api/saved-filters/${filterId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to update saved filter");
  }
  const data = (await response.json()) as { filter: SavedFilter };
  return data.filter;
}

async function deleteSavedFilterRequest(filterId: string): Promise<void> {
  const response = await fetch(`/api/saved-filters/${filterId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to delete saved filter");
  }
}

export function useSavedFilters(workspaceId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: savedFiltersQueryKey(workspaceId),
    queryFn: () => fetchSavedFilters(workspaceId!),
    enabled: !!workspaceId,
  });

  const createMutation = useMutation({
    mutationFn: createSavedFilterRequest,
    onSuccess: (filter) => {
      queryClient.setQueryData<SavedFilter[]>(
        savedFiltersQueryKey(workspaceId),
        (current) => (current ? [...current, filter] : [filter]),
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateSavedFilterInput;
    }) => updateSavedFilterRequest(id, input),
    onSuccess: (filter) => {
      queryClient.setQueryData<SavedFilter[]>(
        savedFiltersQueryKey(workspaceId),
        (current) =>
          current?.map((item) => (item.id === filter.id ? filter : item)),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSavedFilterRequest,
    onSuccess: (_data, filterId) => {
      queryClient.setQueryData<SavedFilter[]>(
        savedFiltersQueryKey(workspaceId),
        (current) => current?.filter((item) => item.id !== filterId) ?? [],
      );
    },
  });

  return {
    filters: query.data ?? [],
    isLoading: query.isLoading,
    createFilter: createMutation.mutateAsync,
    updateFilter: updateMutation.mutateAsync,
    deleteFilter: deleteMutation.mutateAsync,
  };
}
