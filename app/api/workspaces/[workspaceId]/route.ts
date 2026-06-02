import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  deleteWorkspace,
  requireUser,
  updateWorkspace,
} from "@/lib/tasks";
import { updateWorkspaceSchema } from "@/lib/validations/workspace";

type RouteContext = {
  params: Promise<{ workspaceId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { workspaceId } = await context.params;
    const body = updateWorkspaceSchema.parse(await request.json());
    const workspace = await updateWorkspace(user.id, workspaceId, body);
    return NextResponse.json({ workspace });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { workspaceId } = await context.params;
    await deleteWorkspace(user.id, workspaceId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleTaskError(error);
  }
}
