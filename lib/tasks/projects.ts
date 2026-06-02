import { and, asc, eq, inArray } from "drizzle-orm";
import { db, projects, workspaces, type Project } from "@/lib/db";
import type {
  CreateProjectInput,
  ReorderProjectsInput,
  UpdateProjectInput,
} from "@/lib/validations/project";
import { ForbiddenError, NotFoundError } from "./errors";
import { requireWorkspaceAccess } from "./context";

export async function requireProjectAccess(
  userId: string,
  projectId: string,
): Promise<Project> {
  const [row] = await db
    .select({ project: projects })
    .from(projects)
    .innerJoin(workspaces, eq(projects.workspaceId, workspaces.id))
    .where(and(eq(projects.id, projectId), eq(workspaces.ownerId, userId)))
    .limit(1);

  if (!row) {
    throw new ForbiddenError("Project not accessible");
  }

  return row.project;
}

async function assertValidParent(
  userId: string,
  workspaceId: string,
  parentProjectId: string | null | undefined,
  projectId?: string,
) {
  if (!parentProjectId) return;

  const parent = await requireProjectAccess(userId, parentProjectId);

  if (parent.workspaceId !== workspaceId) {
    throw new ForbiddenError("Parent project must be in the same workspace");
  }

  if (parent.parentProjectId) {
    throw new ForbiddenError("Projects can only nest one level deep");
  }

  if (projectId && parentProjectId === projectId) {
    throw new ForbiddenError("A project cannot be its own parent");
  }
}

function nextPosition(siblings: Project[]) {
  if (siblings.length === 0) return 0;
  return Math.max(...siblings.map((project) => project.position)) + 1;
}

export async function listProjects(
  userId: string,
  workspaceId: string,
  options?: { includeArchived?: boolean },
): Promise<Project[]> {
  await requireWorkspaceAccess(userId, workspaceId);

  const rows = await db
    .select()
    .from(projects)
    .where(
      options?.includeArchived
        ? eq(projects.workspaceId, workspaceId)
        : and(
            eq(projects.workspaceId, workspaceId),
            eq(projects.isArchived, false),
          ),
    )
    .orderBy(asc(projects.position), asc(projects.createdAt));

  return rows;
}

export async function getProject(
  userId: string,
  projectId: string,
): Promise<Project> {
  return requireProjectAccess(userId, projectId);
}

export async function createProject(
  userId: string,
  input: CreateProjectInput,
): Promise<Project> {
  await requireWorkspaceAccess(userId, input.workspaceId);
  await assertValidParent(userId, input.workspaceId, input.parentProjectId);

  const siblings = await listProjects(userId, input.workspaceId);
  const peerSiblings = siblings.filter(
    (project) =>
      (project.parentProjectId ?? null) === (input.parentProjectId ?? null),
  );

  const [project] = await db
    .insert(projects)
    .values({
      workspaceId: input.workspaceId,
      parentProjectId: input.parentProjectId ?? null,
      name: input.name,
      icon: input.icon ?? "folder",
      color: input.color ?? "teal",
      position: nextPosition(peerSiblings),
    })
    .returning();

  return project;
}

export async function updateProject(
  userId: string,
  projectId: string,
  input: UpdateProjectInput,
): Promise<Project> {
  const existing = await requireProjectAccess(userId, projectId);

  if (input.parentProjectId !== undefined) {
    await assertValidParent(
      userId,
      existing.workspaceId,
      input.parentProjectId,
      projectId,
    );

    if (input.parentProjectId) {
      const descendants = await db
        .select({ id: projects.id })
        .from(projects)
        .where(eq(projects.parentProjectId, projectId));

      if (descendants.length > 0 && input.parentProjectId !== null) {
        throw new ForbiddenError(
          "Projects with sub-projects cannot be moved under another project",
        );
      }
    }
  }

  const updates: Partial<typeof projects.$inferInsert> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.icon !== undefined) updates.icon = input.icon;
  if (input.color !== undefined) updates.color = input.color;
  if (input.isArchived !== undefined) updates.isArchived = input.isArchived;
  if (input.parentProjectId !== undefined) {
    updates.parentProjectId = input.parentProjectId;
  }
  if (input.defaultView !== undefined) {
    updates.defaultView = input.defaultView;
  }

  if (Object.keys(updates).length === 0) {
    return existing;
  }

  const [project] = await db
    .update(projects)
    .set(updates)
    .where(eq(projects.id, projectId))
    .returning();

  if (!project) {
    throw new NotFoundError("Project not found");
  }

  return project;
}

export async function deleteProject(
  userId: string,
  projectId: string,
): Promise<void> {
  await requireProjectAccess(userId, projectId);
  await db.delete(projects).where(eq(projects.id, projectId));
}

export async function reorderProjects(
  userId: string,
  input: ReorderProjectsInput,
): Promise<Project[]> {
  await requireWorkspaceAccess(userId, input.workspaceId);

  const ids = input.items.map((item) => item.id);
  const owned = await db
    .select({ id: projects.id })
    .from(projects)
    .where(
      and(
        eq(projects.workspaceId, input.workspaceId),
        inArray(projects.id, ids),
      ),
    );

  if (owned.length !== ids.length) {
    throw new ForbiddenError("One or more projects are not accessible");
  }

  await db.transaction(async (tx) => {
    for (const item of input.items) {
      await assertValidParent(
        userId,
        input.workspaceId,
        item.parentProjectId,
        item.id,
      );

      await tx
        .update(projects)
        .set({
          position: item.position,
          parentProjectId: item.parentProjectId,
        })
        .where(eq(projects.id, item.id));
    }
  });

  return listProjects(userId, input.workspaceId);
}

export async function ensureDefaultSections(
  userId: string,
  projectId: string,
): Promise<void> {
  await requireProjectAccess(userId, projectId);
  const { listSections, createSection } = await import("./sections");
  const existing = await listSections(userId, projectId);
  if (existing.length > 0) return;

  await createSection(userId, projectId, { name: "Backlog" });
}
