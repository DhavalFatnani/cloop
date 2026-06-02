"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Section } from "@/lib/db";
import { offlineJsonMutate, throwIfNotOk } from "@/lib/api/offline-mutate";
import { shouldFetchOnlineResource } from "@/lib/offline/browser-network";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";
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
  const response = await offlineJsonMutate(
    `/api/projects/${projectId}/sections`,
    {
      method: "POST",
      body: input,
    },
  );
  await throwIfNotOk(response, "Failed to create section");
  const data = (await response.json()) as { section: Section };
  return data.section;
}

async function updateSectionRequest(
  sectionId: string,
  input: UpdateSectionInput,
): Promise<Section> {
  const response = await offlineJsonMutate(`/api/sections/${sectionId}`, {
    method: "PATCH",
    body: input,
  });
  await throwIfNotOk(response, "Failed to update section");
  const data = (await response.json()) as { section: Section };
  return data.section;
}

async function deleteSectionRequest(sectionId: string): Promise<void> {
  const response = await offlineJsonMutate(`/api/sections/${sectionId}`, {
    method: "DELETE",
  });
  await throwIfNotOk(response, "Failed to delete section");
}

async function reorderSectionsRequest(
  input: ReorderSectionsInput,
): Promise<Section[]> {
  const response = await offlineJsonMutate("/api/sections/reorder", {
    method: "POST",
    body: input,
  });
  await throwIfNotOk(response, "Failed to reorder sections");
  const data = (await response.json()) as { sections: Section[] };
  return data.sections;
}

export function useSections(projectId: string | null) {
  const queryClient = useQueryClient();
  const listKey = sectionsQueryKey(projectId);

  const query = useQuery({
    queryKey: listKey,
    queryFn: () => fetchSections(projectId!),
    enabled: shouldFetchOnlineResource(projectId),
    initialData: projectId && !shouldFetchOnlineResource(projectId) ? [] : undefined,
  });

  const invalidate = () => {
    if (projectId) {
      queryClient.invalidateQueries({ queryKey: listKey });
    }
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateSectionInput) =>
      createSectionRequest(projectId!, input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Section[]>(listKey);
      const optimistic: Section = {
        id: `optimistic-${crypto.randomUUID()}`,
        projectId: projectId!,
        name: input.name,
        position: previous?.length ?? 0,
        createdAt: new Date(),
      };
      queryClient.setQueryData<Section[]>(listKey, (current) =>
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
    onSuccess: (section, _input, context) => {
      queryClient.setQueryData<Section[]>(listKey, (current) => {
        if (!current) return [section];
        if (context?.optimisticId) {
          return current.map((item) =>
            item.id === context.optimisticId ? section : item,
          );
        }
        return [...current, section];
      });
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
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Section[]>(listKey);
      if (previous) {
        queryClient.setQueryData<Section[]>(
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
    onSuccess: (section) => {
      queryClient.setQueryData<Section[]>(
        listKey,
        (current) =>
          current?.map((item) => (item.id === section.id ? section : item)),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSectionRequest,
    onMutate: async (sectionId) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Section[]>(listKey);
      if (previous) {
        queryClient.setQueryData(
          listKey,
          previous.filter((item) => item.id !== sectionId),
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

  const reorderMutation = useMutation({
    mutationFn: reorderSectionsRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Section[]>(listKey);
      if (previous) {
        const next = previous.map((section) => {
          const update = input.items.find((item) => item.id === section.id);
          return update ? { ...section, position: update.position } : section;
        });
        queryClient.setQueryData(listKey, next);
      }
      return { previous };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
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
