"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";
import { useProfileSettings } from "@/hooks/use-profile-settings";
import {
  applyCustomTheme,
  clearCustomTheme,
  DEFAULT_CUSTOM_THEME,
} from "@/lib/theme/custom-theme";
import type { AccentTheme } from "@/lib/validations/profile-settings";

export function AccentThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings } = useProfileSettings();
  const { setTheme } = useTheme();

  useEffect(() => {
    const accent: AccentTheme = settings.accent ?? "jade";
    document.documentElement.dataset.accent = accent;
  }, [settings.accent]);

  useEffect(() => {
    const custom = settings.customTheme;
    if (!custom || Object.keys(custom).length === 0) {
      clearCustomTheme();
      return;
    }
    applyCustomTheme({ ...DEFAULT_CUSTOM_THEME, ...custom });
  }, [settings.customTheme]);

  useEffect(() => {
    if (settings.appearance) {
      setTheme(settings.appearance);
    }
  }, [settings.appearance, setTheme]);

  return children;
}
