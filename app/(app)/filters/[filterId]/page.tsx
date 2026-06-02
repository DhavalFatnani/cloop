"use client";

import { use } from "react";
import { FilteredTasksView } from "@/components/tasks/filtered-tasks-view";
import { useSavedFilters } from "@/hooks/use-saved-filters";
import { useWorkspaces } from "@/hooks/use-workspaces";

export default function SavedFilterPage({
  params,
}: {
  params: Promise<{ filterId: string }>;
}) {
  const { filterId } = use(params);
  const { activeWorkspaceId } = useWorkspaces();
  const { filters } = useSavedFilters(activeWorkspaceId);
  const filter = filters.find((item) => item.id === filterId);

  return (
    <FilteredTasksView
      title={filter?.name ?? "Smart view"}
      description="Saved filter across your workspace."
      baseQuery={{ savedFilterId: filterId }}
      emptyVariant="no-filter-matches"
    />
  );
}
