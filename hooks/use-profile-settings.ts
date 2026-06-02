"use client";

import { useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AccentTheme,
  Appearance,
  ProfileSettings,
} from "@/lib/validations/profile-settings";
import { writeCelebrationSoundPreference } from "@/lib/celebrate/sound-preference";
import {
  applyThemePreferencesToDocument,
  persistThemePreferences,
  readCachedProfileSettings,
  snapshotThemePreferences,
} from "@/lib/theme/theme-preferences";
import { profileSettingsQueryKey } from "@/components/providers/profile-settings-hydrator";
import {
  fetchWithOfflineQueue,
  hasPendingProfileSettingsSync,
  isOfflineQueuedError,
} from "@/lib/offline/mutation-queue";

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
  const response = await fetchWithOfflineQueue("/api/profile", {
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

function applySettingsLocally(settings: ProfileSettings) {
  persistThemePreferences(settings);
  applyThemePreferencesToDocument(snapshotThemePreferences(settings));
  if (settings.celebrationSound !== undefined) {
    writeCelebrationSoundPreference(settings.celebrationSound === true);
  }
}

export function useProfileSettings() {
  const queryClient = useQueryClient();
  const cachedSettings = useMemo(() => readCachedProfileSettings(), []);
  const hasCachedSettings = cachedSettings !== undefined;

  const query = useQuery({
    queryKey: profileSettingsQueryKey(),
    queryFn: fetchProfileSettings,
    staleTime: 60_000,
    initialData: cachedSettings,
    initialDataUpdatedAt: cachedSettings ? Date.now() - 60_000 : undefined,
  });

  useEffect(() => {
    if (!query.data) return;
    if (hasPendingProfileSettingsSync()) return;

    if (query.data.celebrationSound !== undefined) {
      writeCelebrationSoundPreference(query.data.celebrationSound === true);
    }
    persistThemePreferences(query.data);
  }, [query.data]);

  const mutation = useMutation({
    mutationFn: patchProfileSettings,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: profileSettingsQueryKey() });
      const previous =
        queryClient.getQueryData<ProfileSettings>(profileSettingsQueryKey()) ??
        {};
      const next: ProfileSettings = { ...previous, ...input };
      queryClient.setQueryData(profileSettingsQueryKey(), next);
      applySettingsLocally(next);
      return { previous };
    },
    onError: (error, _input, context) => {
      if (isOfflineQueuedError(error)) return;
      if (context?.previous) {
        queryClient.setQueryData(profileSettingsQueryKey(), context.previous);
        applySettingsLocally(context.previous);
      }
    },
    onSuccess: (settings) => {
      queryClient.setQueryData(profileSettingsQueryKey(), settings);
      applySettingsLocally(settings);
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

  const isReady = query.data !== undefined && !query.isPending;

  return {
    settings: query.data ?? {},
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isReady,
    hasCachedSettings,
    hasPendingSync: hasPendingProfileSettingsSync(),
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
