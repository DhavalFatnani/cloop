"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PlusIcon, TagIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useLabels } from "@/hooks/use-labels";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { getLabelColorClass } from "@/lib/task-ui";
import type { Label } from "@/lib/db";

type LabelSummary = Label & { openTaskCount: number };

async function fetchLabelSummary(workspaceId: string): Promise<LabelSummary[]> {
  const response = await fetch(
    `/api/labels/summary?workspaceId=${encodeURIComponent(workspaceId)}`,
  );
  if (!response.ok) throw new Error("Failed to load labels");
  const data = (await response.json()) as { labels: LabelSummary[] };
  return data.labels;
}

export function LabelsView() {
  const { activeWorkspace, activeWorkspaceId } = useWorkspaces();
  const { createLabel } = useLabels(activeWorkspaceId);

  const query = useQuery({
    queryKey: ["labels", "summary", activeWorkspaceId],
    queryFn: () => fetchLabelSummary(activeWorkspaceId!),
    enabled: !!activeWorkspaceId,
  });

  async function handleCreate() {
    const name = window.prompt("Label name");
    if (!name?.trim() || !activeWorkspaceId) return;
    try {
      await createLabel({ workspaceId: activeWorkspaceId, name: name.trim() });
      await query.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create label");
    }
  }

  if (query.isLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  const labels = query.data ?? [];

  return (
    <div className="mx-auto w-full max-w-2xl">
      <header className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-h1 text-ink">Labels</h1>
          <p className="text-small text-ink-muted">
            Workspace labels in {activeWorkspace?.name ?? "this workspace"}.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => void handleCreate()}>
          <PlusIcon className="size-4" />
          New label
        </Button>
      </header>

      {labels.length === 0 ? (
        <EmptyState
          title="No labels yet"
          description="Create labels to organize tasks across projects."
          action={
            <Button onClick={() => void handleCreate()}>
              <PlusIcon className="size-4" />
              Create label
            </Button>
          }
        />
      ) : (
        <div className="grid gap-2">
          {labels.map((label) => (
            <Link
              key={label.id}
              href={`/labels/${label.id}`}
              className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:bg-accent-subtle/40"
            >
              <span className="flex items-center gap-2">
                <TagIcon className="size-4 text-ink-muted" strokeWidth={1.5} />
                <Chip size="sm" className={getLabelColorClass(label.color)}>
                  {label.name}
                </Chip>
              </span>
              <span className="text-caption text-ink-muted">
                {label.openTaskCount}{" "}
                {label.openTaskCount === 1 ? "open task" : "open tasks"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
