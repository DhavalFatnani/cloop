"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Project } from "@/lib/db";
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

async function createProjectRequest(
  input: CreateProjectInput,
): Promise<Project> {
  const response = await fetch("/api/projects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to create project");
  }
  const data = (await response.json()) as { project: Project };
  return data.project;
}

async function updateProjectRequest(
  projectId: string,
  input: UpdateProjectInput,
): Promise<Project> {
  const response = await fetch(`/api/projects/${projectId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to update project");
  }
  const data = (await response.json()) as { project: Project };
  return data.project;
}

async function deleteProjectRequest(projectId: string): Promise<void> {
  const response = await fetch(`/api/projects/${projectId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to delete project");
  }
}

async function reorderProjectsRequest(
  input: ReorderProjectsInput,
): Promise<Project[]> {
  const response = await fetch("/api/projects/reorder", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const data = (await response.json()) as { error?: string };
    throw new Error(data.error ?? "Failed to reorder projects");
  }
  const data = (await response.json()) as { projects: Project[] };
  return data.projects;
}

export function useProjects() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspaces();

  const query = useQuery({
    queryKey: projectsQueryKey(activeWorkspaceId),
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
    onSuccess: (project) => {
      queryClient.setQueryData<Project[]>(
        projectsQueryKey(activeWorkspaceId),
        (current) => (current ? [...current, project] : [project]),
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
    onSuccess: (project) => {
      queryClient.setQueryData<Project[]>(
        projectsQueryKey(activeWorkspaceId),
        (current) =>
          current?.map((item) => (item.id === project.id ? project : item)),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProjectRequest,
    onSuccess: (_data, projectId) => {
      queryClient.setQueryData<Project[]>(
        projectsQueryKey(activeWorkspaceId),
        (current) => current?.filter((item) => item.id !== projectId),
      );
    },
  });

  const reorderMutation = useMutation({
    mutationFn: reorderProjectsRequest,
    onMutate: async (input) => {
      await queryClient.cancelQueries({
        queryKey: projectsQueryKey(activeWorkspaceId),
      });
      const previous = queryClient.getQueryData<Project[]>(
        projectsQueryKey(activeWorkspaceId),
      );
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
        queryClient.setQueryData(
          projectsQueryKey(activeWorkspaceId),
          next,
        );
      }
      return { previous };
    },
    onSuccess: (projects) => {
      queryClient.setQueryData(
        projectsQueryKey(activeWorkspaceId),
        projects,
      );
    },
    onError: (_error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          projectsQueryKey(activeWorkspaceId),
          context.previous,
        );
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
    createProject: createMutation.mutateAsync,
    updateProject: updateMutation.mutateAsync,
    deleteProject: deleteMutation.mutateAsync,
    reorderProjects: reorderMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isReordering: reorderMutation.isPending,
  };
}
