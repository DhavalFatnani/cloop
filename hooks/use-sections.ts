"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Section } from "@/lib/db";
import type {
  CreateSectionInput,
  ReorderSectionsInput,
  UpdateSectionInput,
} from "@/lib/validations/project";

export function sectionsQueryKey(projectId: string | null) {
  return ["sections", projectId] as const;
}

async function fetchSections(projectId: string): Promise<Section[]> {
  const response = await fetch(`/api/projects/${projectId}/sections`);
  if (!response.ok) {
    throw new Error("Failed to load sections");
  }
  const data = (await response.json()) as { sections: Section[] };
  return data.sections;
}

async function createSectionRequest(
  projectId: string,
  input: CreateSectionInput,
): Promise<Section> {
  const response = await fetch(`/api/projects/${projectId}/sections`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to create section");
  }
  const data = (await response.json()) as { section: Section };
  return data.section;
}

async function updateSectionRequest(
  sectionId: string,
  input: UpdateSectionInput,
): Promise<Section> {
  const response = await fetch(`/api/sections/${sectionId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to update section");
  }
  const data = (await response.json()) as { section: Section };
  return data.section;
}

async function deleteSectionRequest(sectionId: string): Promise<void> {
  const response = await fetch(`/api/sections/${sectionId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to delete section");
  }
}

async function reorderSectionsRequest(
  input: ReorderSectionsInput,
): Promise<Section[]> {
  const response = await fetch("/api/sections/reorder", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to reorder sections");
  }
  const data = (await response.json()) as { sections: Section[] };
  return data.sections;
}

export function useSections(projectId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: sectionsQueryKey(projectId),
    queryFn: () => fetchSections(projectId!),
    enabled: !!projectId,
  });

  const invalidate = () => {
    if (projectId) {
      queryClient.invalidateQueries({ queryKey: sectionsQueryKey(projectId) });
    }
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateSectionInput) =>
      createSectionRequest(projectId!, input),
    onSuccess: (section) => {
      queryClient.setQueryData<Section[]>(
        sectionsQueryKey(projectId),
        (current) => (current ? [...current, section] : [section]),
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateSectionInput;
    }) => updateSectionRequest(id, input),
    onSuccess: (section) => {
      queryClient.setQueryData<Section[]>(
        sectionsQueryKey(projectId),
        (current) =>
          current?.map((item) => (item.id === section.id ? section : item)),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSectionRequest,
    onSuccess: (_data, sectionId) => {
      queryClient.setQueryData<Section[]>(
        sectionsQueryKey(projectId),
        (current) => current?.filter((item) => item.id !== sectionId),
      );
    },
  });

  const reorderMutation = useMutation({
    mutationFn: reorderSectionsRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: sectionsQueryKey(projectId) });
      const previous = queryClient.getQueryData<Section[]>(
        sectionsQueryKey(projectId),
      );
      if (previous) {
        const next = previous.map((section) => {
          const update = input.items.find((item) => item.id === section.id);
          return update ? { ...section, position: update.position } : section;
        });
        queryClient.setQueryData(sectionsQueryKey(projectId), next);
      }
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(sectionsQueryKey(projectId), context.previous);
      }
    },
    onSettled: invalidate,
  });

  return {
    sections: query.data ?? [],
    isLoading: query.isLoading,
    createSection: createMutation.mutateAsync,
    updateSection: updateMutation.mutateAsync,
    deleteSection: deleteMutation.mutateAsync,
    reorderSections: reorderMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isReordering: reorderMutation.isPending,
  };
}
