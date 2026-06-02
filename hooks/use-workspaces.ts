"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import type { Workspace } from "@/lib/db";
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
  const response = await fetch("/api/workspaces", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to create workspace");
  }
  const data = (await response.json()) as { workspace: Workspace };
  return data.workspace;
}

async function updateWorkspaceRequest(
  workspaceId: string,
  name: string,
): Promise<Workspace> {
  const response = await fetch(`/api/workspaces/${workspaceId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to update workspace");
  }
  const data = (await response.json()) as { workspace: Workspace };
  return data.workspace;
}

async function deleteWorkspaceRequest(workspaceId: string): Promise<void> {
  const response = await fetch(`/api/workspaces/${workspaceId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to delete workspace");
  }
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
    onSuccess: (workspace) => {
      queryClient.setQueryData<Workspace[]>(workspacesQueryKey, (current) =>
        current ? [...current, workspace] : [workspace],
      );
      setActiveWorkspaceId(workspace.id);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      updateWorkspaceRequest(id, name),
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
