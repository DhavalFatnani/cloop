import { and, asc, eq, ne } from "drizzle-orm";
import { db, workspaces, type Workspace } from "@/lib/db";
import type {
  CreateWorkspaceInput,
  UpdateWorkspaceInput,
} from "@/lib/validations/workspace";
import {
  requireUser,
  requireWorkspaceAccess,
  workspaceOwnedBy,
} from "./context";
import { ForbiddenError, NotFoundError } from "./errors";
import { ensureUserProfile } from "./profiles";

export async function listWorkspaces(userId: string): Promise<Workspace[]> {
  return db
    .select()
    .from(workspaces)
    .where(workspaceOwnedBy(userId))
    .orderBy(asc(workspaces.position), asc(workspaces.createdAt));
}

export async function getWorkspace(
  userId: string,
  workspaceId: string,
): Promise<Workspace> {
  return requireWorkspaceAccess(userId, workspaceId);
}

export async function getDefaultWorkspace(
  userId: string,
): Promise<Workspace | undefined> {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(and(eq(workspaces.ownerId, userId), eq(workspaces.isDefault, true)))
    .limit(1);

  return workspace;
}

/** Bootstrap profile + default workspace, then return all workspaces. */
export async function bootstrapUser(
  displayName?: string | null,
): Promise<Workspace[]> {
  const user = await requireUser();
  await ensureUserProfile(user.id, displayName ?? user.name);
  return listWorkspaces(user.id);
}

export async function createWorkspace(
  userId: string,
  input: CreateWorkspaceInput,
): Promise<Workspace> {
  const existing = await listWorkspaces(userId);
  const maxPosition = existing.reduce(
    (max, workspace) => Math.max(max, workspace.position),
    -1,
  );

  const [workspace] = await db
    .insert(workspaces)
    .values({
      ownerId: userId,
      name: input.name,
      icon: input.icon ?? null,
      color: input.color ?? null,
      isDefault: false,
      position: maxPosition + 1,
    })
    .returning();

  return workspace;
}

export async function updateWorkspace(
  userId: string,
  workspaceId: string,
  input: UpdateWorkspaceInput,
): Promise<Workspace> {
  await requireWorkspaceAccess(userId, workspaceId);

  const updates: Partial<typeof workspaces.$inferInsert> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.icon !== undefined) updates.icon = input.icon;
  if (input.color !== undefined) updates.color = input.color;

  if (Object.keys(updates).length === 0) {
    return requireWorkspaceAccess(userId, workspaceId);
  }

  const [workspace] = await db
    .update(workspaces)
    .set(updates)
    .where(eq(workspaces.id, workspaceId))
    .returning();

  if (!workspace) {
    throw new NotFoundError("Workspace not found");
  }

  return workspace;
}

export async function deleteWorkspace(
  userId: string,
  workspaceId: string,
): Promise<void> {
  const workspace = await requireWorkspaceAccess(userId, workspaceId);
  const all = await listWorkspaces(userId);

  if (all.length <= 1) {
    throw new ForbiddenError("Cannot delete your only workspace");
  }

  await db.transaction(async (tx) => {
    if (workspace.isDefault) {
      const [next] = await tx
        .select()
        .from(workspaces)
        .where(
          and(workspaceOwnedBy(userId), ne(workspaces.id, workspaceId)),
        )
        .orderBy(asc(workspaces.position), asc(workspaces.createdAt))
        .limit(1);

      if (next) {
        await tx
          .update(workspaces)
          .set({ isDefault: true })
          .where(eq(workspaces.id, next.id));
      }
    }

    await tx.delete(workspaces).where(eq(workspaces.id, workspaceId));
  });
}
