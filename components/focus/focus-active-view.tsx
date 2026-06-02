"use client";

import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  CheckIcon,
  CoffeeIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  SkipForwardIcon,
} from "lucide-react";
import { toast } from "sonner";
import { LoopCheckbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { FocusShell } from "@/components/focus/focus-shell";
import { FocusSessionProgress, FocusTimerRing } from "@/components/focus/focus-session-progress";
import { FocusTaskQueue } from "@/components/focus/focus-task-queue";
import { useFocusTimer } from "@/hooks/use-focus-timer";
import { useTask } from "@/hooks/use-tasks";
import { evaluateTaskCompletionCelebration } from "@/lib/celebrate";
import { getCelebrationOptions } from "@/lib/celebrate/preferences";
import { popIn, spring } from "@/lib/motion";
import {
  getFocusSessionProgress,
  useFocusModeStore,
} from "@/stores/focus-mode-store";

function sessionMessage(completed: number, total: number) {
  if (total === 0) return "Let's focus.";
  const remaining = total - completed;
  if (remaining === 0) return "Session complete — every task done!";
  if (remaining === 1) return "One more — finish strong.";
  if (completed === 0) return "First task sets the tone.";
  if (completed / total >= 0.5) return "Over halfway — keep the loop closing.";
  return "Building momentum.";
}

export function FocusActiveView({
  onEndSession,
}: {
  onEndSession: () => void;
}) {
  const queryClient = useQueryClient();
  const plannedTasks = useFocusModeStore((state) => state.plannedTasks);
  const activeTaskIndex = useFocusModeStore((state) => state.activeTaskIndex);
  const advanceAfterTask = useFocusModeStore((state) => state.advanceAfterTask);
  const setActiveTaskIndex = useFocusModeStore((state) => state.setActiveTaskIndex);

  const progress = getFocusSessionProgress(plannedTasks);

  const effectiveActiveIndex = useMemo(() => {
    const current = plannedTasks[activeTaskIndex];
    if (current?.status === "pending") return activeTaskIndex;
    const pendingIdx = plannedTasks.findIndex((item) => item.status === "pending");
    return pendingIdx >= 0 ? pendingIdx : activeTaskIndex;
  }, [plannedTasks, activeTaskIndex]);

  const activePlanned = plannedTasks[effectiveActiveIndex] ?? null;
  const activeTaskId =
    activePlanned?.status === "pending" ? activePlanned.id : null;

  const { task, completeTask, isLoading } = useTask(activeTaskId);
  const timer = useFocusTimer();

  const displayTitle = task?.title ?? activePlanned?.title ?? "Focus";
  const allDone = progress.pending === 0 && progress.total > 0;

  const encouragement = useMemo(
    () => sessionMessage(progress.completed, progress.total),
    [progress.completed, progress.total],
  );

  async function handleCompleteCurrent() {
    if (!activePlanned || !task || task.isCompleted) return;
    try {
      await completeTask({ id: task.id, input: { isCompleted: true } });
      advanceAfterTask(task.id, "completed");

      const nextProgress = getFocusSessionProgress(
        plannedTasks.map((item) =>
          item.id === task.id ? { ...item, status: "completed" as const } : item,
        ),
      );

      if (nextProgress.pending === 0) {
        evaluateTaskCompletionCelebration(
          queryClient,
          task,
          true,
          getCelebrationOptions(queryClient),
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to complete");
    }
  }

  function handleSkipCurrent() {
    if (!activePlanned) return;
    advanceAfterTask(activePlanned.id, "skipped");
  }

  return (
    <FocusShell
      label={`Focus · ${progress.completed}/${progress.total} done`}
      onClose={onEndSession}
      onEndSession={onEndSession}
      intensity={0.95 + progress.rate * 0.05}
    >
      <div className="mx-auto grid w-full max-w-6xl min-h-0 flex-1 gap-6 px-5 pb-6 lg:grid-cols-[1fr_280px] sm:px-8">
        <main className="flex min-h-0 flex-col items-center justify-center gap-8">
          <motion.div
            variants={popIn}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center gap-4 text-center"
          >
            <FocusSessionProgress
              completed={progress.completed}
              total={progress.total}
              size={96}
            />
            <p className="text-caption font-medium tracking-wide text-accent uppercase">
              {encouragement}
            </p>
          </motion.div>

          {isLoading && !task ? (
            <div className="h-10 w-64 animate-pulse rounded-lg bg-surface/60" />
          ) : (
            <motion.div
              key={activePlanned?.id ?? "empty"}
              variants={popIn}
              initial="hidden"
              animate="visible"
              className="flex max-w-2xl flex-col items-center gap-5 px-4 text-center"
            >
              {activePlanned && !allDone ? (
                <>
                  <LoopCheckbox
                    checked={false}
                    onCheckedChange={(checked) => {
                      if (checked) void handleCompleteCurrent();
                    }}
                    aria-label={`Complete ${displayTitle}`}
                    className="scale-125"
                  />
                  <h1 className="font-display text-h1 text-balance text-ink">
                    {displayTitle}
                  </h1>
                  {task?.description ? (
                    <p className="max-w-lg text-small text-ink-muted">
                      {task.description}
                    </p>
                  ) : null}
                </>
              ) : (
                <div className="space-y-3">
                  <h1 className="font-display text-h1 text-ink">
                    Session queue cleared
                  </h1>
                  <p className="text-small text-ink-muted">
                    End the session to see your analytics recap.
                  </p>
                  <Button onClick={onEndSession}>View session summary</Button>
                </div>
              )}
            </motion.div>
          )}

          {!allDone && activePlanned ? (
            <motion.div
              variants={popIn}
              initial="hidden"
              animate="visible"
              transition={{ delay: 0.05, ...spring.gentle }}
              className="flex flex-col items-center gap-4"
            >
              <FocusTimerRing progress={timer.progress} label={timer.formatted} />
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    timer.isRunning ? timer.pause() : timer.start()
                  }
                >
                  {timer.isRunning ? (
                    <>
                      <PauseIcon className="size-4" />
                      Pause
                    </>
                  ) : (
                    <>
                      <PlayIcon className="size-4" />
                      Start timer
                    </>
                  )}
                </Button>
                <Button size="sm" variant="ghost" onClick={timer.reset}>
                  <RotateCcwIcon className="size-4" />
                  Reset
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    timer.switchPhase(
                      timer.phase === "work" ? "break" : "work",
                    )
                  }
                >
                  <CoffeeIcon className="size-4" />
                  {timer.phase === "work" ? "Break" : "Work"}
                </Button>
              </div>
            </motion.div>
          ) : null}

          {!allDone && activePlanned ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button onClick={() => void handleCompleteCurrent()}>
                <CheckIcon className="size-4" />
                Complete task
              </Button>
              <Button variant="outline" onClick={handleSkipCurrent}>
                <SkipForwardIcon className="size-4" />
                Skip for now
              </Button>
            </div>
          ) : null}
        </main>

        <aside className="flex min-h-0 flex-col rounded-xl border border-border/70 bg-surface/40 p-4 backdrop-blur-sm">
          <h2 className="mb-3 text-caption font-medium tracking-wide text-ink-muted uppercase">
            Session queue
          </h2>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <FocusTaskQueue
              tasks={plannedTasks}
              activeIndex={effectiveActiveIndex}
              onSelect={setActiveTaskIndex}
            />
          </div>
          <p className="mt-3 border-t border-border/60 pt-3 text-caption text-ink-muted">
            <Kbd>Esc</Kbd> ends session · Click a pending task to jump
          </p>
        </aside>
      </div>
    </FocusShell>
  );
}
