"use client";

import { use } from "react";
import { FilteredTasksView } from "@/components/tasks/filtered-tasks-view";
import { useLabels } from "@/hooks/use-labels";
import { useWorkspaces } from "@/hooks/use-workspaces";

export default function LabelDetailPage({
  params,
}: {
  params: Promise<{ labelId: string }>;
}) {
  const { labelId } = use(params);
  const { activeWorkspaceId } = useWorkspaces();
  const { labels } = useLabels(activeWorkspaceId);
  const label = labels.find((item) => item.id === labelId);

  return (
    <FilteredTasksView
      title={label?.name ?? "Label"}
      description="Tasks with this label across the workspace."
      baseQuery={{}}
      fixedOptions={{ labelIds: [labelId], sortBy: "dueDate", sortOrder: "asc" }}
      emptyVariant="no-filter-matches"
    />
  );
}
