import { create } from "zustand";

export const ONBOARDING_STORAGE_KEY = "cloop-onboarding-complete";

function readLocalComplete(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeLocalComplete() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, "1");
  } catch {
    // ignore quota / private mode
  }
}

type OnboardingStore = {
  hydrated: boolean;
  localComplete: boolean;
  hydrate: () => void;
  markComplete: () => void;
};

export const useOnboardingStore = create<OnboardingStore>((set) => ({
  hydrated: false,
  localComplete: false,
  hydrate: () =>
    set({
      hydrated: true,
      localComplete: readLocalComplete(),
    }),
  markComplete: () => {
    writeLocalComplete();
    set({ localComplete: true, hydrated: true });
  },
}));

export function isOnboardingCompleteLocal(): boolean {
  return readLocalComplete();
}
