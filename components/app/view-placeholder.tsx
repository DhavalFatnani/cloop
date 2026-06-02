"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { useWorkspaces } from "@/hooks/use-workspaces";

type ViewPlaceholderProps = {
  title: string;
  description: string;
};

export function ViewPlaceholder({ title, description }: ViewPlaceholderProps) {
  const { activeWorkspace, isLoading } = useWorkspaces();

  return (
    <EmptyState
      title={title}
      description={
        isLoading
          ? description
          : activeWorkspace
            ? `${description} Currently scoped to ${activeWorkspace.name}.`
            : description
      }
    />
  );
}
