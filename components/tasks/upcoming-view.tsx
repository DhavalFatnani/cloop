"use client";

import { ScheduledDayGroups } from "@/components/tasks/scheduled-day-groups";
import { Skeleton } from "@/components/ui/skeleton";
import { useUpcomingTasks } from "@/hooks/use-scheduled-tasks";
import { useWorkspaces } from "@/hooks/use-workspaces";

export function UpcomingView() {
  const { activeWorkspace, activeWorkspaceId } = useWorkspaces();
  const {
    days,
    isLoading,
    completeTask,
    updateTask,
    rescheduleTask,
  } = useUpcomingTasks(activeWorkspaceId);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <header className="mb-6">
        <h1 className="font-display text-h1 text-ink">Upcoming</h1>
        <p className="text-small text-ink-muted">
          The next seven days in {activeWorkspace?.name ?? "this workspace"}.
          Drag tasks between days to reschedule.
        </p>
      </header>

      {activeWorkspaceId ? (
        <ScheduledDayGroups
          groups={days}
          workspaceId={activeWorkspaceId}
          onComplete={(id, isCompleted) =>
            completeTask({ id, input: { isCompleted } })
          }
          onTitleChange={(id, title) => updateTask({ id, input: { title } })}
          onReschedule={async (input) => {
            await rescheduleTask(input);
          }}
        />
      ) : null}
    </div>
  );
}
