import type {
  AccentTheme,
  Appearance,
  ProfileSettings,
} from "@/lib/validations/profile-settings";
import type { CustomTheme } from "@/lib/theme/custom-theme";

export const THEME_PREFERENCES_COOKIE = "cloop-theme-preferences";
export const THEME_PREFERENCES_STORAGE_KEY = "cloop-theme-preferences";
export const PROFILE_SETTINGS_STORAGE_KEY = "cloop-profile-settings";

export type ThemePreferencesSnapshot = {
  accent?: AccentTheme;
  appearance?: Appearance;
  customTheme?: CustomTheme;
};

export function snapshotThemePreferences(
  settings: ProfileSettings,
): ThemePreferencesSnapshot {
  return {
    accent: settings.accent,
    appearance: settings.appearance,
    customTheme: settings.customTheme,
  };
}

export function parseThemePreferencesSnapshot(
  raw: string | undefined | null,
): ThemePreferencesSnapshot | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ThemePreferencesSnapshot;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readCachedThemePreferences(): ThemePreferencesSnapshot | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(THEME_PREFERENCES_STORAGE_KEY);
    if (raw) return parseThemePreferencesSnapshot(raw);
  } catch {
    // ignore
  }

  try {
    const parts = document.cookie ? document.cookie.split("; ") : [];
    for (const part of parts) {
      if (part.startsWith(`${THEME_PREFERENCES_COOKIE}=`)) {
        return parseThemePreferencesSnapshot(
          decodeURIComponent(part.slice(THEME_PREFERENCES_COOKIE.length + 1)),
        );
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export function readCachedProfileSettings(): ProfileSettings | undefined {
  if (typeof window === "undefined") return undefined;

  try {
    const raw = localStorage.getItem(PROFILE_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProfileSettings;
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch {
    // ignore
  }

  const theme = readCachedThemePreferences();
  if (!theme) return undefined;

  return {
    accent: theme.accent,
    appearance: theme.appearance,
    customTheme: theme.customTheme,
  };
}

export function getServerHtmlTheme(snapshot: ThemePreferencesSnapshot | null): {
  accent: AccentTheme;
  darkClass: string | null;
  style: Record<string, string>;
  texture: string | null;
} {
  const accent = snapshot?.accent ?? "jade";
  const darkClass =
    snapshot?.appearance === "dark"
      ? "dark"
      : snapshot?.appearance === "light"
        ? null
        : null;

  const style: Record<string, string> = {};
  const custom = snapshot?.customTheme;
  if (custom?.accentHue !== undefined) {
    style["--accent-hue"] = String(custom.accentHue);
  }
  if (custom?.neutralHue !== undefined) {
    style["--neutral-hue"] = String(custom.neutralHue);
  }

  return {
    accent,
    darkClass,
    style,
    texture: custom?.texture ?? null,
  };
}

export function applyThemePreferencesToDocument(
  snapshot: ThemePreferencesSnapshot | null | undefined,
): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  if (!snapshot) return;

  if (snapshot.accent) {
    root.dataset.accent = snapshot.accent;
  }

  const appearance = snapshot.appearance;
  if (appearance === "dark") {
    root.classList.add("dark");
  } else if (appearance === "light") {
    root.classList.remove("dark");
  } else if (appearance === "system" || !appearance) {
    const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.classList.toggle("dark", isDark);
  }

  const custom = snapshot.customTheme;
  if (custom?.accentHue !== undefined) {
    root.style.setProperty("--accent-hue", String(custom.accentHue));
  }
  if (custom?.neutralHue !== undefined) {
    root.style.setProperty("--neutral-hue", String(custom.neutralHue));
  }
  if (custom?.texture) {
    root.dataset.texture = custom.texture;
  }
}

export function appearanceMatchesDocument(appearance: Appearance): boolean {
  if (typeof document === "undefined") return true;
  const isDark = document.documentElement.classList.contains("dark");
  if (appearance === "dark") return isDark;
  if (appearance === "light") return !isDark;
  return (
    window.matchMedia("(prefers-color-scheme: dark)").matches === isDark
  );
}

/** Runs before paint — applies cached theme, then reveals the page. */
export const THEME_INIT_SCRIPT = `(function(){var root=document.documentElement;try{var k=${JSON.stringify(THEME_PREFERENCES_STORAGE_KEY)};var c=${JSON.stringify(THEME_PREFERENCES_COOKIE)};var raw=localStorage.getItem(k);var prefs=null;if(raw){try{prefs=JSON.parse(raw);}catch(e){}}if(!prefs){var parts=document.cookie?document.cookie.split("; "):[];for(var i=0;i<parts.length;i++){if(parts[i].indexOf(c+"=")===0){try{prefs=JSON.parse(decodeURIComponent(parts[i].slice(c.length+1)));}catch(e){}}break;}}if(prefs){if(prefs.accent)root.dataset.accent=prefs.accent;var appearance=prefs.appearance;var isDark=appearance==="dark"||(appearance!=="light"&&(appearance==="system"||!appearance)&&window.matchMedia("(prefers-color-scheme: dark)").matches);root.classList.toggle("dark",isDark);if(appearance){try{localStorage.setItem("theme",appearance);}catch(e){}}var t=prefs.customTheme;if(t){if(t.accentHue!=null)root.style.setProperty("--accent-hue",String(t.accentHue));if(t.neutralHue!=null)root.style.setProperty("--neutral-hue",String(t.neutralHue));if(t.texture)root.dataset.texture=t.texture;}}}catch(e){}finally{root.dataset.themeReady="true";}})();`;

export function persistThemePreferences(settings: ProfileSettings): void {
  if (typeof window === "undefined") return;

  const snapshot = snapshotThemePreferences(settings);
  const themeEncoded = JSON.stringify(snapshot);

  try {
    localStorage.setItem(THEME_PREFERENCES_STORAGE_KEY, themeEncoded);
    localStorage.setItem(PROFILE_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    if (snapshot.appearance) {
      localStorage.setItem("theme", snapshot.appearance);
    }
  } catch {
    // Private browsing / quota — cookie fallback still helps next SSR.
  }

  document.cookie = `${THEME_PREFERENCES_COOKIE}=${encodeURIComponent(themeEncoded)}; path=/; max-age=31536000; SameSite=Lax`;
}
