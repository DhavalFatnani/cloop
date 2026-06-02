"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Label } from "@/lib/db";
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
  const response = await fetch("/api/labels", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to create label");
  }
  const data = (await response.json()) as { label: Label };
  return data.label;
}

export function useLabels(workspaceId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: labelsQueryKey(workspaceId),
    queryFn: () => fetchLabels(workspaceId!),
    enabled: !!workspaceId,
  });

  const createMutation = useMutation({
    mutationFn: createLabelRequest,
    onSuccess: (label) => {
      queryClient.setQueryData<Label[]>(
        labelsQueryKey(workspaceId),
        (current) => (current ? [...current, label] : [label]),
      );
    },
  });

  return {
    labels: query.data ?? [],
    isLoading: query.isLoading,
    createLabel: createMutation.mutateAsync,
  };
}
