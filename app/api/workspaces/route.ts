import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  bootstrapUser,
  createWorkspace,
  requireUser,
} from "@/lib/tasks";
import { createWorkspaceSchema } from "@/lib/validations/workspace";

export async function GET() {
  try {
    const workspaces = await bootstrapUser();
    return NextResponse.json({ workspaces });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createWorkspaceSchema.parse(await request.json());
    const workspace = await createWorkspace(user.id, body);
    return NextResponse.json({ workspace }, { status: 201 });
  } catch (error) {
    return handleTaskError(error);
  }
}
