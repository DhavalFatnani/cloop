import type { MilestoneEvent } from "@/lib/celebrate/types";
import {
  getLastCelebrationAt,
  hasCelebratedToday,
} from "@/lib/celebrate/storage";

const MIN_INTERVAL_MS = 45_000;

export function canCelebrate(milestone: MilestoneEvent): boolean {
  if (typeof window === "undefined") return false;

  if (hasCelebratedToday(milestone.dedupeKey)) {
    return false;
  }

  const lastAt = getLastCelebrationAt();
  if (Date.now() - lastAt < MIN_INTERVAL_MS) {
    return false;
  }

  return true;
}

export function pickBestMilestone(
  milestones: MilestoneEvent[],
): MilestoneEvent | null {
  if (milestones.length === 0) return null;

  const eligible = milestones.filter(canCelebrate);
  if (eligible.length === 0) return null;

  return eligible.sort((a, b) => b.priority - a.priority)[0] ?? null;
}
