"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useProfileSettings } from "@/hooks/use-profile-settings";
import { useWorkspaces } from "@/hooks/use-workspaces";

function AppBootstrapSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-4" aria-busy="true" aria-label="Loading">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-8 w-24" />
      </div>
      <Skeleton className="h-10 w-full max-w-md" />
      <div className="space-y-2">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    </div>
  );
}

export function AppBootstrapGate({ children }: { children: React.ReactNode }) {
  const { isReady: profileReady, hasCachedSettings } = useProfileSettings();
  const { isLoading: workspacesLoading, isReady: workspacesReady } =
    useWorkspaces();

  const waitingForProfile = !profileReady && !hasCachedSettings;
  const waitingForWorkspaces = !workspacesReady && workspacesLoading;

  if (waitingForProfile || waitingForWorkspaces) {
    return <AppBootstrapSkeleton />;
  }

  return children;
}
