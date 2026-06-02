import { z } from "zod";
import { customThemeSchema } from "@/lib/theme/custom-theme";

export const accentThemeSchema = z.enum(["jade", "cobalt", "rose", "amber"]);
export type AccentTheme = z.infer<typeof accentThemeSchema>;

export const appearanceSchema = z.enum(["light", "dark", "system"]);
export type Appearance = z.infer<typeof appearanceSchema>;

export const profileSettingsSchema = z.object({
  accent: accentThemeSchema.optional(),
  appearance: appearanceSchema.optional(),
  /** Optional short chime on milestone celebrations — off by default */
  celebrationSound: z.boolean().optional(),
  /** OKLCH hue overrides and expressive-surface texture */
  customTheme: customThemeSchema.optional(),
  /** Master toggle for optional UI sounds — off by default */
  soundsEnabled: z.boolean().optional(),
  /** Focus mode ambient soundscape — off by default */
  focusAmbientSound: z.boolean().optional(),
  /** Synced when first-run onboarding finishes */
  onboardingComplete: z.boolean().optional(),
});

export type ProfileSettings = z.infer<typeof profileSettingsSchema>;

export const updateProfileSettingsSchema = profileSettingsSchema.partial();

export type UpdateProfileSettingsInput = z.infer<
  typeof updateProfileSettingsSchema
>;

export const ACCENT_THEMES: {
  id: AccentTheme;
  label: string;
}[] = [
  { id: "jade", label: "Jade" },
  { id: "cobalt", label: "Cobalt" },
  { id: "rose", label: "Rose" },
  { id: "amber", label: "Amber" },
];
