"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SavedFilter } from "@/lib/db";
import { offlineJsonMutate, throwIfNotOk } from "@/lib/api/offline-mutate";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";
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
  const response = await offlineJsonMutate("/api/saved-filters", {
    method: "POST",
    body: input,
  });
  await throwIfNotOk(response, "Failed to create saved filter");
  const data = (await response.json()) as { filter: SavedFilter };
  return data.filter;
}

async function updateSavedFilterRequest(
  filterId: string,
  input: UpdateSavedFilterInput,
): Promise<SavedFilter> {
  const response = await offlineJsonMutate(`/api/saved-filters/${filterId}`, {
    method: "PATCH",
    body: input,
  });
  await throwIfNotOk(response, "Failed to update saved filter");
  const data = (await response.json()) as { filter: SavedFilter };
  return data.filter;
}

async function deleteSavedFilterRequest(filterId: string): Promise<void> {
  const response = await offlineJsonMutate(`/api/saved-filters/${filterId}`, {
    method: "DELETE",
  });
  await throwIfNotOk(response, "Failed to delete saved filter");
}

export function useSavedFilters(workspaceId: string | null) {
  const queryClient = useQueryClient();
  const listKey = savedFiltersQueryKey(workspaceId);

  const query = useQuery({
    queryKey: listKey,
    queryFn: () => fetchSavedFilters(workspaceId!),
    enabled: !!workspaceId,
  });

  const createMutation = useMutation({
    mutationFn: createSavedFilterRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<SavedFilter[]>(listKey);
      const optimistic: SavedFilter = {
        id: `optimistic-${crypto.randomUUID()}`,
        workspaceId: input.workspaceId,
        name: input.name,
        query: input.query,
        position: previous?.length ?? 0,
        createdAt: new Date(),
      };
      queryClient.setQueryData<SavedFilter[]>(listKey, (current) =>
        current ? [...current, optimistic] : [optimistic],
      );
      return { previous, optimisticId: optimistic.id };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (filter, _input, context) => {
      queryClient.setQueryData<SavedFilter[]>(listKey, (current) => {
        if (!current) return [filter];
        if (context?.optimisticId) {
          return current.map((item) =>
            item.id === context.optimisticId ? filter : item,
          );
        }
        return [...current, filter];
      });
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
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<SavedFilter[]>(listKey);
      if (previous) {
        queryClient.setQueryData<SavedFilter[]>(
          listKey,
          previous.map((item) =>
            item.id === id ? { ...item, ...input, name: input.name ?? item.name } : item,
          ),
        );
      }
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (filter) => {
      queryClient.setQueryData<SavedFilter[]>(
        listKey,
        (current) =>
          current?.map((item) => (item.id === filter.id ? filter : item)),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSavedFilterRequest,
    onMutate: async (filterId) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<SavedFilter[]>(listKey);
      if (previous) {
        queryClient.setQueryData(
          listKey,
          previous.filter((item) => item.id !== filterId),
        );
      }
      return { previous };
    },
    onError: (error, _id, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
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
