import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  deleteProject,
  getProject,
  requireUser,
  updateProject,
} from "@/lib/tasks";
import { updateProjectSchema } from "@/lib/validations/project";

type RouteContext = {
  params: Promise<{ projectId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { projectId } = await context.params;
    const project = await getProject(user.id, projectId);
    return NextResponse.json({ project });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { projectId } = await context.params;
    const body = updateProjectSchema.parse(await request.json());
    const project = await updateProject(user.id, projectId, body);
    return NextResponse.json({ project });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { projectId } = await context.params;
    await deleteProject(user.id, projectId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleTaskError(error);
  }
}
