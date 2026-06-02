import type { QueryClient } from "@tanstack/react-query";
import type { TaskWithLabels } from "@/lib/task-types";
import { detectMilestones, detectStreakMilestone } from "@/lib/celebrate/detect";
import { triggerCompletionHaptic } from "@/lib/celebrate/haptics";
import { pickBestMilestone } from "@/lib/celebrate/rate-limit";
import { playCelebrationChime } from "@/lib/celebrate/sound";
import { markMilestoneCelebrated, recordCompletionDay, hasCompletedAnyTask, markCompletedAnyTask } from "@/lib/celebrate/storage";
import type { MilestoneEvent } from "@/lib/celebrate/types";
import { useCelebrationStore } from "@/stores/celebration-store";

export type CelebrateOptions = {
  playSound?: boolean;
  reducedFrequency?: boolean;
};

export function celebrate(
  milestone: MilestoneEvent,
  options?: CelebrateOptions,
) {
  if (typeof window === "undefined") return;

  markMilestoneCelebrated(milestone.kind, milestone.dedupeKey);
  triggerCompletionHaptic("medium");

  if (options?.playSound) {
    playCelebrationChime();
  }

  useCelebrationStore.getState().show(milestone);
}

export function evaluateTaskCompletionCelebration(
  queryClient: QueryClient,
  task: TaskWithLabels,
  isCompleting: boolean,
  options?: CelebrateOptions & { projectName?: string },
) {
  if (!isCompleting || typeof window === "undefined") return;

  const isFirstEver = !hasCompletedAnyTask();
  if (isFirstEver) {
    markCompletedAnyTask();
  }

  const streakDays = recordCompletionDay();
  const milestones = detectMilestones({
    task,
    queryClient,
    projectName: options?.projectName,
    isFirstEver,
  });

  const streakMilestone = detectStreakMilestone(streakDays);
  if (streakMilestone) {
    milestones.push(streakMilestone);
  }

  const best = pickBestMilestone(milestones);
  if (!best) return;

  celebrate(best, {
    playSound: options?.playSound,
    reducedFrequency: options?.reducedFrequency,
  });
}

export { detectMilestones } from "@/lib/celebrate/detect";
export type { MilestoneEvent, MilestoneKind } from "@/lib/celebrate/types";
