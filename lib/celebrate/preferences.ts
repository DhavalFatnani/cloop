import type { QueryClient } from "@tanstack/react-query";
import type { ProfileSettings } from "@/lib/validations/profile-settings";
import type { CelebrateOptions } from "@/lib/celebrate/index";
import { readCelebrationSoundPreference } from "@/lib/celebrate/sound-preference";

export function getCelebrationOptions(
  queryClient: QueryClient,
): CelebrateOptions {
  const settings = queryClient.getQueryData<ProfileSettings>([
    "profile-settings",
  ]);

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const playSound =
    settings?.soundsEnabled === true ||
    settings?.celebrationSound === true ||
    readCelebrationSoundPreference();

  return {
    playSound,
    reducedFrequency: prefersReducedMotion,
  };
}
