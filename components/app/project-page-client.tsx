"use client";

import { useMemo, useState } from "react";
import { notFound } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArchiveRestoreIcon } from "lucide-react";
import { toast } from "sonner";
import { ProjectBoardView } from "@/components/app/project-board-view";
import { ProjectCalendarView } from "@/components/app/project-calendar-view";
import { ProjectIcon } from "@/components/app/project-icon";
import { ProjectSectionsView } from "@/components/app/project-sections-view";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { projectsQueryKey, useProjects } from "@/hooks/use-projects";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { isOptimisticId } from "@/lib/offline/mutation-queue";
import type { ProjectDefaultView } from "@/lib/validations/project";

type ProjectPageClientProps = {
  projectId: string;
};

const VIEW_OPTIONS: { value: ProjectDefaultView; label: string }[] = [
  { value: "list", label: "List" },
  { value: "board", label: "Board" },
  { value: "calendar", label: "Calendar" },
];

export function ProjectPageClient({ projectId }: ProjectPageClientProps) {
  const queryClient = useQueryClient();
  const { activeWorkspace, activeWorkspaceId, isLoading: workspaceLoading } =
    useWorkspaces();
  const { projects, isLoading: projectsLoading, updateProject } = useProjects();
  const [viewOverrides, setViewOverrides] = useState<
    Record<string, ProjectDefaultView>
  >({});

  const project = useMemo(() => {
    const fromHook = projects.find((item) => item.id === projectId);
    if (fromHook) return fromHook;
    const cached = queryClient.getQueryData<typeof projects>(
      projectsQueryKey(activeWorkspaceId),
    );
    return cached?.find((item) => item.id === projectId);
  }, [projects, projectId, queryClient, activeWorkspaceId]);

  const view =
    viewOverrides[projectId] ?? project?.defaultView ?? ("list" as const);

  const isOfflineOptimistic = isOptimisticId(projectId);
  const waitingForKnownProject =
    !project && !isOfflineOptimistic && (workspaceLoading || projectsLoading);

  if (waitingForKnownProject) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  if (!project) {
    notFound();
  }

  if (project.workspaceId !== activeWorkspace?.id) {
    return (
      <EmptyState
        title="Project not in this workspace"
        description="Switch workspaces to view this project."
      />
    );
  }

  const isWideView = view === "board" || view === "calendar";

  function handleViewChange(next: ProjectDefaultView) {
    setViewOverrides((current) => ({ ...current, [projectId]: next }));
    void updateProject({
      id: project!.id,
      input: { defaultView: next },
    }).catch((error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to save view preference",
      );
    });
  }

  return (
    <div
      className={
        isWideView ? "mx-auto w-full max-w-7xl" : "mx-auto w-full max-w-3xl"
      }
    >
      {isOfflineOptimistic && (
        <div
          className="mb-4 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-small text-ink"
          role="status"
        >
          This project is saved locally and will sync when you reconnect.
        </div>
      )}
      {project.isArchived && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 px-4 py-3">
          <p className="text-small text-ink-muted">
            This project is archived and hidden from the sidebar.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              try {
                await updateProject({
                  id: project.id,
                  input: { isArchived: false },
                });
                toast.success(`Restored ${project.name}`);
              } catch (error) {
                toast.error(
                  error instanceof Error ? error.message : "Failed to unarchive",
                );
              }
            }}
          >
            <ArchiveRestoreIcon className="size-4" />
            Unarchive
          </Button>
        </div>
      )}
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <ProjectIcon
            icon={project.icon}
            color={project.color}
            className="size-10 rounded-lg [&_svg]:size-5"
          />
          <div>
            <h1 className="font-display text-h1 text-ink">{project.name}</h1>
            <p className="text-small text-ink-muted">
              {activeWorkspace?.name ?? "Workspace"}
            </p>
          </div>
        </div>
        <SegmentedControl
          value={view}
          onValueChange={handleViewChange}
          options={VIEW_OPTIONS}
        />
      </header>
      {view === "list" && <ProjectSectionsView projectId={project.id} />}
      {view === "board" && <ProjectBoardView projectId={project.id} />}
      {view === "calendar" && <ProjectCalendarView projectId={project.id} />}
    </div>
  );
}
