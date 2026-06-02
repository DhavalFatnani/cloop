import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  createProject,
  listProjects,
  requireUser,
} from "@/lib/tasks";
import { createProjectSchema } from "@/lib/validations/project";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const workspaceId = new URL(request.url).searchParams.get("workspaceId");
    const includeArchived =
      new URL(request.url).searchParams.get("includeArchived") === "true";

    if (!workspaceId) {
      return NextResponse.json(
        { error: "workspaceId is required" },
        { status: 400 },
      );
    }

    const projects = await listProjects(user.id, workspaceId, {
      includeArchived,
    });
    return NextResponse.json({ projects });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createProjectSchema.parse(await request.json());
    const project = await createProject(user.id, body);

    const { ensureDefaultSections } = await import("@/lib/tasks/projects");
    await ensureDefaultSections(user.id, project.id);

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleTaskError(error);
  }
}
