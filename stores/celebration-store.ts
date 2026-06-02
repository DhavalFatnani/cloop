import { create } from "zustand";
import type { MilestoneEvent } from "@/lib/celebrate/types";

type CelebrationStore = {
  active: MilestoneEvent | null;
  show: (milestone: MilestoneEvent) => void;
  dismiss: () => void;
};

export const useCelebrationStore = create<CelebrationStore>((set) => ({
  active: null,
  show: (milestone) => set({ active: milestone }),
  dismiss: () => set({ active: null }),
}));
