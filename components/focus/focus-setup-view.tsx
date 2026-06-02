"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { FocusShell } from "@/components/focus/focus-shell";
import { FocusSessionPanel } from "@/components/focus/focus-session-panel";
import { FocusSetupToolbar } from "@/components/focus/focus-setup-toolbar";
import { FocusTaskListView } from "@/components/focus/focus-task-list-view";
import { FocusTaskPicker } from "@/components/focus/focus-task-picker";
import { useFocusCandidateTasks } from "@/hooks/use-focus-candidate-tasks";
import { useLabels } from "@/hooks/use-labels";
import { useProjects } from "@/hooks/use-projects";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { flattenFocusLayout } from "@/lib/focus/candidates";
import {
  formatFocusDuration,
  getFocusLifetimeStats,
} from "@/lib/focus/session-history";
import {
  DEFAULT_FOCUS_FILTERS,
  applyFiltersToLayout,
  buildUpcomingDateKeys,
  filterFocusTasks,
  sortFocusTasks,
  type FocusSortBy,
  type FocusTaskFilters,
} from "@/lib/focus/task-filters";
import { getClientSchedulingParams } from "@/lib/scheduling/client";
import { useFocusModeStore } from "@/stores/focus-mode-store";
import type { TaskWithLabels } from "@/lib/task-types";

export function FocusSetupView({ onClose }: { onClose: () => void }) {
  const { activeWorkspaceId, isLoading: workspaceLoading } = useWorkspaces();
  const { tree, activeProjects, isLoading: projectsLoading } = useProjects();
  const { labels } = useLabels(activeWorkspaceId);
  const { asOf, tzOffset } = getClientSchedulingParams();

  const [filters, setFilters] = useState<FocusTaskFilters>(DEFAULT_FOCUS_FILTERS);
  const [sortBy, setSortBy] = useState<FocusSortBy>("priority");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [viewMode, setViewMode] = useState<"list" | "workspace">("list");

  const plannedTasks = useFocusModeStore((state) => state.plannedTasks);
  const togglePlannedTask = useFocusModeStore((state) => state.togglePlannedTask);
  const selectPlannedTasks = useFocusModeStore((state) => state.selectPlannedTasks);
  const clearPlannedTasks = useFocusModeStore((state) => state.clearPlannedTasks);
  const beginSession = useFocusModeStore((state) => state.beginSession);

  const {
    layout,
    allTasks,
    sectionsByProjectId,
    isLoading: tasksLoading,
    isReady,
  } = useFocusCandidateTasks(activeWorkspaceId);

  const filterContext = useMemo(
    () => ({
      asOf,
      tzOffset,
      upcomingDateKeys: buildUpcomingDateKeys(asOf),
    }),
    [asOf, tzOffset],
  );

  const projectMap = useMemo(
    () => new Map(activeProjects.map((project) => [project.id, project])),
    [activeProjects],
  );

  const knownProjectIds = useMemo(
    () => new Set(activeProjects.map((project) => project.id)),
    [activeProjects],
  );

  const filteredLayout = useMemo(
    () =>
      applyFiltersToLayout(
        layout,
        filters,
        filterContext,
        sortBy,
        sortOrder,
      ),
    [layout, filters, filterContext, sortBy, sortOrder],
  );

  const filteredListTasks = useMemo(
    () =>
      sortFocusTasks(
        filterFocusTasks(allTasks, filters, filterContext),
        sortBy,
        sortOrder,
      ),
    [allTasks, filters, filterContext, sortBy, sortOrder],
  );

  const shownCount =
    viewMode === "list"
      ? filteredListTasks.length
      : flattenFocusLayout(filteredLayout).length;

  const selectedIds = useMemo(
    () => new Set(plannedTasks.map((task) => task.id)),
    [plannedTasks],
  );

  const plannedTaskDetails = useMemo(() => {
    const byId = new Map(allTasks.map((task) => [task.id, task]));
    return plannedTasks
      .map((planned) => byId.get(planned.id))
      .filter((task): task is TaskWithLabels => task !== undefined);
  }, [allTasks, plannedTasks]);

  const stats = getFocusLifetimeStats();
  const isLoading =
    workspaceLoading || !activeWorkspaceId || tasksLoading || projectsLoading;
  const isEmpty = isReady && shownCount === 0;

  function toggleTask(task: TaskWithLabels) {
    togglePlannedTask({ id: task.id, title: task.title });
  }

  function patchFilters(patch: Partial<FocusTaskFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  return (
    <FocusShell label="Focus · Plan your session" onClose={onClose}>
      <div className="mx-auto flex h-full w-full max-w-6xl min-h-0 flex-1 flex-col gap-4 px-5 pb-6 lg:flex-row lg:px-8">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
          <FocusSetupToolbar
            filters={filters}
            onFiltersChange={patchFilters}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            sortOrder={sortOrder}
            onSortOrderChange={setSortOrder}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            labels={labels}
            projects={activeProjects}
            shownCount={shownCount}
            disabled={isLoading}
          />

          {stats.totalSessions > 0 ? (
            <p className="text-caption text-ink-muted">
              Lifetime: {stats.totalTasksCompleted} tasks ·{" "}
              {formatFocusDuration(stats.totalFocusMinutes * 60_000)} ·{" "}
              {stats.averageCompletionRate}% avg hit rate ·{" "}
              <Link href="/focus" className="text-accent hover:underline">
                View history
              </Link>
            </p>
          ) : null}

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <p className="text-caption text-ink-muted">
              {plannedTasks.length} selected for this session
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  selectPlannedTasks(
                    (viewMode === "list"
                      ? filteredListTasks
                      : flattenFocusLayout(filteredLayout)
                    ).map((task) => ({
                      id: task.id,
                      title: task.title,
                    })),
                  )
                }
                disabled={shownCount === 0}
              >
                Select all shown
              </Button>
            </div>
          </div>

          <ScrollArea className="min-h-[320px] flex-1 rounded-xl border border-border/70 bg-paper/30 p-4">
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : isEmpty ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <SparklesIcon className="size-8 text-ink-muted" strokeWidth={1.5} />
                <p className="text-small text-ink-muted">
                  {filters.search.trim() ||
                  filters.priorities.length > 0 ||
                  filters.labelIds.length > 0 ||
                  filters.energies.length > 0 ||
                  filters.dueScope !== "all" ||
                  filters.projectId
                    ? "No tasks match your filters. Try clearing some filters."
                    : "No open tasks in this workspace yet. Add tasks to inbox or a project, or focus from a task's detail sheet."}
                </p>
              </div>
            ) : viewMode === "list" ? (
              <FocusTaskListView
                tasks={filteredListTasks}
                projectMap={projectMap}
                sectionsByProjectId={sectionsByProjectId}
                selectedIds={selectedIds}
                onToggle={toggleTask}
              />
            ) : (
              <FocusTaskPicker
                layout={filteredLayout}
                projectTree={tree}
                projectMap={projectMap}
                sectionsByProjectId={sectionsByProjectId}
                knownProjectIds={knownProjectIds}
                selectedIds={selectedIds}
                onToggle={toggleTask}
                search={filters.search}
              />
            )}
          </ScrollArea>
        </div>

        <FocusSessionPanel
          plannedTasks={plannedTasks}
          plannedTaskDetails={plannedTaskDetails}
          onRemove={(taskId) =>
            togglePlannedTask({
              id: taskId,
              title: plannedTasks.find((task) => task.id === taskId)?.title ?? "",
            })
          }
          onClear={clearPlannedTasks}
          onStart={beginSession}
          disabled={isLoading}
        />
      </div>
    </FocusShell>
  );
}
