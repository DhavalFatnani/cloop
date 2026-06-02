import { eq } from "drizzle-orm";
import { db, profiles, workspaces, type Profile } from "@/lib/db";
import type {
  ProfileSettings,
  UpdateProfileSettingsInput,
} from "@/lib/validations/profile-settings";
import { profileSettingsSchema } from "@/lib/validations/profile-settings";

const DEFAULT_WORKSPACE_NAME = "Personal";

export async function getProfile(userId: string): Promise<Profile | undefined> {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  return profile;
}

export async function getProfileSettings(
  userId: string,
): Promise<ProfileSettings> {
  const profile = await ensureUserProfile(userId);
  return profileSettingsSchema.parse(profile.settings ?? {});
}

export async function updateProfileSettings(
  userId: string,
  input: UpdateProfileSettingsInput,
): Promise<ProfileSettings> {
  const profile = await ensureUserProfile(userId);
  const current = profileSettingsSchema.parse(profile.settings ?? {});
  const next = profileSettingsSchema.parse({ ...current, ...input });

  await db
    .update(profiles)
    .set({ settings: next })
    .where(eq(profiles.id, userId));

  return next;
}

/**
 * Ensures a profile exists for the user. On first creation, also creates the
 * default "Personal" workspace.
 */
export async function ensureUserProfile(
  userId: string,
  displayName?: string | null,
): Promise<Profile> {
  const existing = await getProfile(userId);
  if (existing) {
    return existing;
  }

  return db.transaction(async (tx) => {
    const [profile] = await tx
      .insert(profiles)
      .values({
        id: userId,
        displayName: displayName ?? null,
      })
      .returning();

    await tx.insert(workspaces).values({
      ownerId: userId,
      name: DEFAULT_WORKSPACE_NAME,
      isDefault: true,
      position: 0,
    });

    return profile;
  });
}
