import { z } from "zod";

export const customThemeSchema = z.object({
  accentHue: z.number().min(0).max(360).optional(),
  neutralHue: z.number().min(0).max(360).optional(),
  texture: z.enum(["none", "grain"]).optional(),
});

export type CustomTheme = z.infer<typeof customThemeSchema>;

export function clearCustomTheme() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.removeProperty("--accent-hue");
  root.style.removeProperty("--neutral-hue");
  root.dataset.texture = "none";
}

export function applyCustomTheme(theme: CustomTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme.accentHue !== undefined) {
    root.style.setProperty("--accent-hue", String(theme.accentHue));
  } else {
    root.style.removeProperty("--accent-hue");
  }
  if (theme.neutralHue !== undefined) {
    root.style.setProperty("--neutral-hue", String(theme.neutralHue));
  } else {
    root.style.removeProperty("--neutral-hue");
  }
  root.dataset.texture = theme.texture ?? "none";
}

export function exportThemeJson(theme: CustomTheme): string {
  return JSON.stringify({ version: 1, theme }, null, 2);
}

export function importThemeJson(raw: string): CustomTheme {
  const parsed = JSON.parse(raw) as unknown;
  if (parsed && typeof parsed === "object" && "theme" in parsed) {
    return customThemeSchema.parse((parsed as { theme: unknown }).theme);
  }
  return customThemeSchema.parse(parsed);
}

export const DEFAULT_CUSTOM_THEME: CustomTheme = {
  accentHue: 175,
  neutralHue: 250,
  texture: "none",
};
