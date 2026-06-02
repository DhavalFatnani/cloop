"use client";

import { useLayoutEffect } from "react";
import { useTheme } from "next-themes";
import { useProfileSettings } from "@/hooks/use-profile-settings";
import { clearCustomTheme } from "@/lib/theme/custom-theme";
import {
  appearanceMatchesDocument,
  applyThemePreferencesToDocument,
  persistThemePreferences,
  snapshotThemePreferences,
} from "@/lib/theme/theme-preferences";

export function AccentThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings, isReady, isFetching, hasCachedSettings } = useProfileSettings();
  const { setTheme } = useTheme();

  useLayoutEffect(() => {
    if (!isReady) return;

    const custom = settings.customTheme;
    const hasCustom =
      !!custom && Object.keys(custom).some((key) => custom[key as keyof typeof custom] !== undefined);

    applyThemePreferencesToDocument(snapshotThemePreferences(settings));

    if (!hasCustom) {
      clearCustomTheme();
    }

    if (
      settings.appearance &&
      !appearanceMatchesDocument(settings.appearance)
    ) {
      setTheme(settings.appearance);
    }

    persistThemePreferences(settings);
    document.documentElement.dataset.themeReady = "true";
  }, [settings, isReady, setTheme]);

  useLayoutEffect(() => {
    if (isReady || !isFetching || hasCachedSettings) return;
    document.documentElement.dataset.themeReady = "false";
  }, [isReady, isFetching, hasCachedSettings]);

  return children;
}
