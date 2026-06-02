"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Project } from "@/lib/db";
import { offlineJsonMutate, throwIfNotOk } from "@/lib/api/offline-mutate";
import { isOfflineQueuedError, createOptimisticId } from "@/lib/offline/mutation-queue";
import { buildOptimisticProject } from "@/lib/projects/build-optimistic-project";
import { buildProjectTree, type ProjectTreeNode } from "@/lib/project-tree";
import type {
  CreateProjectInput,
  ReorderProjectsInput,
  UpdateProjectInput,
} from "@/lib/validations/project";
import { useWorkspaces } from "@/hooks/use-workspaces";

export function projectsQueryKey(workspaceId: string | null) {
  return ["projects", workspaceId] as const;
}

async function fetchProjects(workspaceId: string): Promise<Project[]> {
  const response = await fetch(
    `/api/projects?workspaceId=${encodeURIComponent(workspaceId)}&includeArchived=true`,
  );
  if (!response.ok) {
    throw new Error("Failed to load projects");
  }
  const data = (await response.json()) as { projects: Project[] };
  return data.projects;
}

type CreateProjectVariables = CreateProjectInput & { clientId: string };

async function createProjectRequest(
  input: CreateProjectVariables,
): Promise<Project> {
  const { clientId, ...body } = input;
  const response = await offlineJsonMutate("/api/projects", {
    method: "POST",
    body,
    clientId,
  });
  await throwIfNotOk(response, "Failed to create project");
  const data = (await response.json()) as { project: Project };
  return data.project;
}

async function updateProjectRequest(
  projectId: string,
  input: UpdateProjectInput,
): Promise<Project> {
  const response = await offlineJsonMutate(`/api/projects/${projectId}`, {
    method: "PATCH",
    body: input,
  });
  await throwIfNotOk(response, "Failed to update project");
  const data = (await response.json()) as { project: Project };
  return data.project;
}

async function deleteProjectRequest(projectId: string): Promise<void> {
  const response = await offlineJsonMutate(`/api/projects/${projectId}`, {
    method: "DELETE",
  });
  await throwIfNotOk(response, "Failed to delete project");
}

async function reorderProjectsRequest(
  input: ReorderProjectsInput,
): Promise<Project[]> {
  const response = await offlineJsonMutate("/api/projects/reorder", {
    method: "POST",
    body: input,
  });
  await throwIfNotOk(response, "Failed to reorder projects");
  const data = (await response.json()) as { projects: Project[] };
  return data.projects;
}

function replaceOptimisticProject(
  current: Project[] | undefined,
  optimisticId: string | undefined,
  project: Project,
): Project[] {
  if (!current) return [project];
  if (optimisticId) {
    return current.map((item) => (item.id === optimisticId ? project : item));
  }
  return [...current, project];
}

export function useProjects() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspaces();
  const listKey = projectsQueryKey(activeWorkspaceId);

  const query = useQuery({
    queryKey: listKey,
    queryFn: () => fetchProjects(activeWorkspaceId!),
    enabled: !!activeWorkspaceId,
  });

  const projects = query.data ?? [];
  const activeProjects = projects.filter((project) => !project.isArchived);
  const archivedProjects = projects.filter((project) => project.isArchived);
  const tree: ProjectTreeNode[] = buildProjectTree(activeProjects);
  const archivedTree: ProjectTreeNode[] = buildProjectTree(archivedProjects);

  const createMutation = useMutation({
    mutationFn: createProjectRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Project[]>(listKey);
      const optimistic = buildOptimisticProject(
        input,
        input.clientId,
        previous?.length ?? 0,
      );
      queryClient.setQueryData<Project[]>(listKey, (current) =>
        current ? [...current, optimistic] : [optimistic],
      );
      return { previous, optimisticId: input.clientId };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
    onSuccess: (project, _input, context) => {
      queryClient.setQueryData<Project[]>(listKey, (current) =>
        replaceOptimisticProject(current, context?.optimisticId, project),
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateProjectInput;
    }) => updateProjectRequest(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Project[]>(listKey);
      if (previous) {
        queryClient.setQueryData<Project[]>(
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
    onSuccess: (project) => {
      queryClient.setQueryData<Project[]>(
        listKey,
        (current) =>
          current?.map((item) => (item.id === project.id ? project : item)),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProjectRequest,
    onMutate: async (projectId) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Project[]>(listKey);
      if (previous) {
        queryClient.setQueryData(
          listKey,
          previous.filter((item) => item.id !== projectId),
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
    mutationFn: reorderProjectsRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Project[]>(listKey);
      if (previous) {
        const next = previous.map((project) => {
          const update = input.items.find((item) => item.id === project.id);
          return update
            ? {
                ...project,
                position: update.position,
                parentProjectId: update.parentProjectId,
              }
            : project;
        });
        queryClient.setQueryData(listKey, next);
      }
      return { previous };
    },
    onSuccess: (projects) => {
      queryClient.setQueryData(listKey, projects);
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
    },
  });

  return {
    projects,
    activeProjects,
    archivedProjects,
    tree,
    archivedTree,
    isLoading: query.isLoading,
    isError: query.isError,
    createProject: async (input: CreateProjectInput) => {
      const clientId = createOptimisticId();
      try {
        return await createMutation.mutateAsync({ ...input, clientId });
      } catch (error) {
        if (!isOfflineQueuedError(error)) throw error;
        const cached = queryClient.getQueryData<Project[]>(listKey);
        return (
          cached?.find((project) => project.id === clientId) ??
          buildOptimisticProject(input, clientId)
        );
      }
    },
    updateProject: updateMutation.mutateAsync,
    deleteProject: deleteMutation.mutateAsync,
    reorderProjects: reorderMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isReordering: reorderMutation.isPending,
  };
}
