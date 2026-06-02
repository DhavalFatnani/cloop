"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import type { Workspace } from "@/lib/db";
import { offlineJsonMutate, throwIfNotOk } from "@/lib/api/offline-mutate";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";
import { useUiStore } from "@/lib/stores/ui";

export const workspacesQueryKey = ["workspaces"] as const;

async function fetchWorkspaces(): Promise<Workspace[]> {
  const response = await fetch("/api/workspaces");
  if (!response.ok) {
    throw new Error("Failed to load workspaces");
  }
  const data = (await response.json()) as { workspaces: Workspace[] };
  return data.workspaces;
}

async function createWorkspaceRequest(name: string): Promise<Workspace> {
  const response = await offlineJsonMutate("/api/workspaces", {
    method: "POST",
    body: { name },
  });
  await throwIfNotOk(response, "Failed to create workspace");
  const data = (await response.json()) as { workspace: Workspace };
  return data.workspace;
}

async function updateWorkspaceRequest(
  workspaceId: string,
  name: string,
): Promise<Workspace> {
  const response = await offlineJsonMutate(`/api/workspaces/${workspaceId}`, {
    method: "PATCH",
    body: { name },
  });
  await throwIfNotOk(response, "Failed to update workspace");
  const data = (await response.json()) as { workspace: Workspace };
  return data.workspace;
}

async function deleteWorkspaceRequest(workspaceId: string): Promise<void> {
  const response = await offlineJsonMutate(`/api/workspaces/${workspaceId}`, {
    method: "DELETE",
  });
  await throwIfNotOk(response, "Failed to delete workspace");
}

export function useWorkspaces() {
  const queryClient = useQueryClient();
  const activeWorkspaceId = useUiStore((state) => state.activeWorkspaceId);
  const setActiveWorkspaceId = useUiStore((state) => state.setActiveWorkspaceId);

  const query = useQuery({
    queryKey: workspacesQueryKey,
    queryFn: fetchWorkspaces,
  });

  useEffect(() => {
    const workspaces = query.data;
    if (!workspaces || workspaces.length === 0) return;

    const isValid = workspaces.some(
      (workspace) => workspace.id === activeWorkspaceId,
    );

    if (!activeWorkspaceId || !isValid) {
      const fallback =
        workspaces.find((workspace) => workspace.isDefault) ?? workspaces[0];
      setActiveWorkspaceId(fallback.id);
    }
  }, [query.data, activeWorkspaceId, setActiveWorkspaceId]);

  const activeWorkspace =
    query.data?.find((workspace) => workspace.id === activeWorkspaceId) ??
    null;

  const createMutation = useMutation({
    mutationFn: createWorkspaceRequest,
    onMutate: async (name) => {
      await queryClient.cancelQueries({ queryKey: workspacesQueryKey });
      const previous = queryClient.getQueryData<Workspace[]>(workspacesQueryKey);
      const optimistic: Workspace = {
        id: `optimistic-${crypto.randomUUID()}`,
        ownerId: "",
        name,
        icon: null,
        color: null,
        isDefault: false,
        position: previous?.length ?? 0,
        settings: {},
        createdAt: new Date(),
      };
      queryClient.setQueryData<Workspace[]>(workspacesQueryKey, (current) =>
        current ? [...current, optimistic] : [optimistic],
      );
      setActiveWorkspaceId(optimistic.id);
      return { previous, optimisticId: optimistic.id };
    },
    onError: (error, _name, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(workspacesQueryKey, context.previous);
      }
    },
    onSuccess: (workspace, _name, context) => {
      queryClient.setQueryData<Workspace[]>(workspacesQueryKey, (current) => {
        if (!current) return [workspace];
        if (context?.optimisticId) {
          return current.map((item) =>
            item.id === context.optimisticId ? workspace : item,
          );
        }
        return [...current, workspace];
      });
      setActiveWorkspaceId(workspace.id);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      updateWorkspaceRequest(id, name),
    onMutate: async ({ id, name }) => {
      await queryClient.cancelQueries({ queryKey: workspacesQueryKey });
      const previous = queryClient.getQueryData<Workspace[]>(workspacesQueryKey);
      if (previous) {
        queryClient.setQueryData<Workspace[]>(
          workspacesQueryKey,
          previous.map((item) => (item.id === id ? { ...item, name } : item)),
        );
      }
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(workspacesQueryKey, context.previous);
      }
    },
    onSuccess: (workspace) => {
      queryClient.setQueryData<Workspace[]>(workspacesQueryKey, (current) =>
        current?.map((item) =>
          item.id === workspace.id ? workspace : item,
        ),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWorkspaceRequest,
    onMutate: async (workspaceId) => {
      await queryClient.cancelQueries({ queryKey: workspacesQueryKey });
      const previous = queryClient.getQueryData<Workspace[]>(workspacesQueryKey);
      if (previous) {
        queryClient.setQueryData(
          workspacesQueryKey,
          previous.filter((item) => item.id !== workspaceId),
        );
      }
      return { previous, workspaceId };
    },
    onError: (error, _id, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(workspacesQueryKey, context.previous);
      }
    },
    onSuccess: (_data, workspaceId) => {
      queryClient.setQueryData<Workspace[]>(workspacesQueryKey, (current) => {
        const next = current?.filter((item) => item.id !== workspaceId) ?? [];
        if (activeWorkspaceId === workspaceId && next.length > 0) {
          const fallback =
            next.find((workspace) => workspace.isDefault) ?? next[0];
          setActiveWorkspaceId(fallback.id);
        }
        return next;
      });
    },
  });

  return {
    workspaces: query.data ?? [],
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isReady: query.data !== undefined,
    isError: query.isError,
    error: query.error,
    createWorkspace: createMutation.mutateAsync,
    updateWorkspace: updateMutation.mutateAsync,
    deleteWorkspace: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
