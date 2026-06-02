"use client";

import { useLayoutEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  applyThemePreferencesToDocument,
  persistThemePreferences,
  snapshotThemePreferences,
} from "@/lib/theme/theme-preferences";
import type { ProfileSettings } from "@/lib/validations/profile-settings";

export function profileSettingsQueryKey() {
  return ["profile-settings"] as const;
}

export function ProfileSettingsHydrator({
  settings,
}: {
  settings: ProfileSettings | null;
}) {
  const queryClient = useQueryClient();

  if (settings) {
    queryClient.setQueryData(profileSettingsQueryKey(), settings);
  }

  useLayoutEffect(() => {
    if (!settings) return;

    applyThemePreferencesToDocument(snapshotThemePreferences(settings));
    persistThemePreferences(settings);
    document.documentElement.dataset.themeReady = "true";
  }, [settings]);

  return null;
}
