import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { createLabel, listLabels, requireUser } from "@/lib/tasks";
import { createLabelSchema } from "@/lib/validations/label";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const workspaceId = new URL(request.url).searchParams.get("workspaceId");

    if (!workspaceId) {
      return NextResponse.json(
        { error: "workspaceId is required" },
        { status: 400 },
      );
    }

    const labels = await listLabels(user.id, workspaceId);
    return NextResponse.json({ labels });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createLabelSchema.parse(await request.json());
    const label = await createLabel(user.id, body);
    return NextResponse.json({ label }, { status: 201 });
  } catch (error) {
    return handleTaskError(error);
  }
}
