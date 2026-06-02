"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AccentTheme,
  Appearance,
  ProfileSettings,
} from "@/lib/validations/profile-settings";
import { writeCelebrationSoundPreference } from "@/lib/celebrate/sound-preference";

async function fetchProfileSettings(): Promise<ProfileSettings> {
  const response = await fetch("/api/profile");
  if (!response.ok) {
    throw new Error("Failed to load settings");
  }
  const data = (await response.json()) as { settings: ProfileSettings };
  return data.settings;
}

async function patchProfileSettings(
  input: Partial<ProfileSettings>,
): Promise<ProfileSettings> {
  const response = await fetch("/api/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error("Failed to save settings");
  }
  const data = (await response.json()) as { settings: ProfileSettings };
  return data.settings;
}

export function useProfileSettings() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["profile-settings"],
    queryFn: fetchProfileSettings,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (query.data?.celebrationSound !== undefined) {
      writeCelebrationSoundPreference(query.data.celebrationSound === true);
    }
  }, [query.data?.celebrationSound]);

  const mutation = useMutation({
    mutationFn: patchProfileSettings,
    onMutate: (input) => {
      if (input.celebrationSound !== undefined) {
        writeCelebrationSoundPreference(input.celebrationSound);
      }
    },
    onSuccess: (settings) => {
      queryClient.setQueryData(["profile-settings"], settings);
      writeCelebrationSoundPreference(settings.celebrationSound === true);
    },
  });

  function setAccent(accent: AccentTheme) {
    mutation.mutate({ accent });
  }

  function setAppearance(appearance: Appearance) {
    mutation.mutate({ appearance });
  }

  function setCelebrationSound(celebrationSound: boolean) {
    mutation.mutate({ celebrationSound });
  }

  function patchSettings(input: Partial<ProfileSettings>) {
    return mutation.mutateAsync(input);
  }

  function setCustomTheme(
    customTheme: ProfileSettings["customTheme"] | undefined,
  ) {
    mutation.mutate({ customTheme });
  }

  function setSoundsEnabled(soundsEnabled: boolean) {
    mutation.mutate({ soundsEnabled });
  }

  function setFocusAmbientSound(focusAmbientSound: boolean) {
    mutation.mutate({ focusAmbientSound });
  }

  return {
    settings: query.data ?? {},
    isLoading: query.isLoading,
    setAccent,
    setAppearance,
    setCelebrationSound,
    patchSettings,
    setCustomTheme,
    setSoundsEnabled,
    setFocusAmbientSound,
    isSaving: mutation.isPending,
  };
}
