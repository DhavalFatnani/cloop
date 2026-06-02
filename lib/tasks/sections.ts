import { and, asc, eq, inArray } from "drizzle-orm";
import { db, projects, sections, workspaces, type Section } from "@/lib/db";
import type {
  CreateSectionInput,
  ReorderSectionsInput,
  UpdateSectionInput,
} from "@/lib/validations/project";
import { requireProjectAccess } from "./projects";
import { ForbiddenError, NotFoundError } from "./errors";

async function requireSectionAccess(
  userId: string,
  sectionId: string,
): Promise<Section> {
  const [row] = await db
    .select({ section: sections })
    .from(sections)
    .innerJoin(projects, eq(sections.projectId, projects.id))
    .innerJoin(workspaces, eq(projects.workspaceId, workspaces.id))
    .where(and(eq(sections.id, sectionId), eq(workspaces.ownerId, userId)))
    .limit(1);

  if (!row) {
    throw new ForbiddenError("Section not accessible");
  }

  return row.section;
}

function nextPosition(existing: Section[]) {
  if (existing.length === 0) return 0;
  return Math.max(...existing.map((section) => section.position)) + 1;
}

export async function listSections(
  userId: string,
  projectId: string,
): Promise<Section[]> {
  await requireProjectAccess(userId, projectId);

  return db
    .select()
    .from(sections)
    .where(eq(sections.projectId, projectId))
    .orderBy(asc(sections.position), asc(sections.createdAt));
}

export async function createSection(
  userId: string,
  projectId: string,
  input: CreateSectionInput,
): Promise<Section> {
  await requireProjectAccess(userId, projectId);
  const existing = await listSections(userId, projectId);

  const [section] = await db
    .insert(sections)
    .values({
      projectId,
      name: input.name,
      position: nextPosition(existing),
    })
    .returning();

  return section;
}

export async function updateSection(
  userId: string,
  sectionId: string,
  input: UpdateSectionInput,
): Promise<Section> {
  await requireSectionAccess(userId, sectionId);

  if (input.name === undefined) {
    return requireSectionAccess(userId, sectionId);
  }

  const [section] = await db
    .update(sections)
    .set({ name: input.name })
    .where(eq(sections.id, sectionId))
    .returning();

  if (!section) {
    throw new NotFoundError("Section not found");
  }

  return section;
}

export async function deleteSection(
  userId: string,
  sectionId: string,
): Promise<void> {
  await requireSectionAccess(userId, sectionId);
  await db.delete(sections).where(eq(sections.id, sectionId));
}

export async function reorderSections(
  userId: string,
  input: ReorderSectionsInput,
): Promise<Section[]> {
  await requireProjectAccess(userId, input.projectId);

  const ids = input.items.map((item) => item.id);
  const owned = await db
    .select({ id: sections.id })
    .from(sections)
    .where(
      and(
        eq(sections.projectId, input.projectId),
        inArray(sections.id, ids),
      ),
    );

  if (owned.length !== ids.length) {
    throw new ForbiddenError("One or more sections are not accessible");
  }

  await db.transaction(async (tx) => {
    for (const item of input.items) {
      await tx
        .update(sections)
        .set({ position: item.position })
        .where(eq(sections.id, item.id));
    }
  });

  return listSections(userId, input.projectId);
}
