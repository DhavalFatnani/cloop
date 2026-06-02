"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Label } from "@/lib/db";
import { offlineJsonMutate, throwIfNotOk } from "@/lib/api/offline-mutate";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";
import type { CreateLabelInput } from "@/lib/validations/label";

export function labelsQueryKey(workspaceId: string | null) {
  return ["labels", workspaceId] as const;
}

async function fetchLabels(workspaceId: string): Promise<Label[]> {
  const response = await fetch(
    `/api/labels?workspaceId=${encodeURIComponent(workspaceId)}`,
  );
  if (!response.ok) throw new Error("Failed to load labels");
  const data = (await response.json()) as { labels: Label[] };
  return data.labels;
}

async function createLabelRequest(input: CreateLabelInput): Promise<Label> {
  const response = await offlineJsonMutate("/api/labels", {
    method: "POST",
    body: input,
  });
  await throwIfNotOk(response, "Failed to create label");
  const data = (await response.json()) as { label: Label };
  return data.label;
}

export function useLabels(workspaceId: string | null) {
  const queryClient = useQueryClient();
  const listKey = labelsQueryKey(workspaceId);

  const query = useQuery({
    queryKey: listKey,
    queryFn: () => fetchLabels(workspaceId!),
    enabled: !!workspaceId,
  });

  const createMutation = useMutation({
    mutationFn: createLabelRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Label[]>(listKey);
      const optimistic: Label = {
        id: `optimistic-${crypto.randomUUID()}`,
        workspaceId: input.workspaceId,
        name: input.name,
        color: input.color ?? "teal",
      };
      queryClient.setQueryData<Label[]>(listKey, (current) =>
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
    onSuccess: (label, _input, context) => {
      queryClient.setQueryData<Label[]>(listKey, (current) => {
        if (!current) return [label];
        if (context?.optimisticId) {
          return current.map((item) =>
            item.id === context.optimisticId ? label : item,
          );
        }
        return [...current, label];
      });
    },
  });

  return {
    labels: query.data ?? [],
    isLoading: query.isLoading,
    createLabel: createMutation.mutateAsync,
  };
}
