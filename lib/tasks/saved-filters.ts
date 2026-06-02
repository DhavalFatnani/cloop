import { and, asc, eq } from "drizzle-orm";
import { db, savedFilters, workspaces, type SavedFilter } from "@/lib/db";
import type {
  CreateSavedFilterInput,
  ReorderSavedFiltersInput,
  UpdateSavedFilterInput,
} from "@/lib/validations/saved-filter";
import type { SavedFilterQuery } from "@/lib/validations/task-filter";
import { ForbiddenError, NotFoundError } from "./errors";
import { requireWorkspaceAccess } from "./context";

export async function listSavedFilters(
  userId: string,
  workspaceId: string,
): Promise<SavedFilter[]> {
  await requireWorkspaceAccess(userId, workspaceId);

  return db
    .select()
    .from(savedFilters)
    .where(eq(savedFilters.workspaceId, workspaceId))
    .orderBy(asc(savedFilters.position), asc(savedFilters.createdAt));
}

export async function getSavedFilter(
  userId: string,
  filterId: string,
): Promise<SavedFilter> {
  const [row] = await db
    .select({ filter: savedFilters })
    .from(savedFilters)
    .innerJoin(workspaces, eq(savedFilters.workspaceId, workspaces.id))
    .where(and(eq(savedFilters.id, filterId), eq(workspaces.ownerId, userId)))
    .limit(1);

  if (!row) {
    throw new ForbiddenError("Saved filter not accessible");
  }

  return row.filter;
}

export async function createSavedFilter(
  userId: string,
  input: CreateSavedFilterInput,
): Promise<SavedFilter> {
  await requireWorkspaceAccess(userId, input.workspaceId);

  const siblings = await listSavedFilters(userId, input.workspaceId);
  const position =
    siblings.length === 0
      ? 0
      : Math.max(...siblings.map((item) => item.position)) + 1;

  const [filter] = await db
    .insert(savedFilters)
    .values({
      workspaceId: input.workspaceId,
      name: input.name,
      query: input.query,
      position,
    })
    .returning();

  return filter;
}

export async function updateSavedFilter(
  userId: string,
  filterId: string,
  input: UpdateSavedFilterInput,
): Promise<SavedFilter> {
  await getSavedFilter(userId, filterId);

  const updates: Partial<typeof savedFilters.$inferInsert> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.query !== undefined) {
    updates.query = input.query as SavedFilterQuery;
  }

  const [filter] = await db
    .update(savedFilters)
    .set(updates)
    .where(eq(savedFilters.id, filterId))
    .returning();

  if (!filter) {
    throw new NotFoundError("Saved filter not found");
  }

  return filter;
}

export async function deleteSavedFilter(
  userId: string,
  filterId: string,
): Promise<void> {
  await getSavedFilter(userId, filterId);
  await db.delete(savedFilters).where(eq(savedFilters.id, filterId));
}

export async function reorderSavedFilters(
  userId: string,
  input: ReorderSavedFiltersInput,
): Promise<SavedFilter[]> {
  await requireWorkspaceAccess(userId, input.workspaceId);

  await db.transaction(async (tx) => {
    for (const item of input.items) {
      await tx
        .update(savedFilters)
        .set({ position: item.position })
        .where(eq(savedFilters.id, item.id));
    }
  });

  return listSavedFilters(userId, input.workspaceId);
}
