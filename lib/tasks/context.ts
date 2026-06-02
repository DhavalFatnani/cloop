import { and, eq, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth/server";
import { db, workspaces } from "@/lib/db";
import { ForbiddenError, UnauthorizedError } from "./errors";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export async function requireUser(): Promise<AuthUser> {
  const { data: session } = await auth.getSession();
  const user = session?.user;

  if (!user?.id) {
    throw new UnauthorizedError();
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

export async function getOwnedWorkspaceIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.ownerId, userId));

  return rows.map((row) => row.id);
}

export async function requireWorkspaceAccess(
  userId: string,
  workspaceId: string,
) {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(eq(workspaces.id, workspaceId), eq(workspaces.ownerId, userId)),
    )
    .limit(1);

  if (!workspace) {
    throw new ForbiddenError("Workspace not accessible");
  }

  return workspace;
}

export async function requireWorkspaceIdsAccess(
  userId: string,
  workspaceIds: string[],
) {
  if (workspaceIds.length === 0) {
    return [];
  }

  const owned = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(
      and(
        eq(workspaces.ownerId, userId),
        inArray(workspaces.id, workspaceIds),
      ),
    );

  if (owned.length !== workspaceIds.length) {
    throw new ForbiddenError("One or more workspaces are not accessible");
  }

  return owned.map((row) => row.id);
}

/** SQL filter: workspace belongs to user. Use in every workspace-scoped query. */
export function workspaceOwnedBy(userId: string) {
  return eq(workspaces.ownerId, userId);
}
