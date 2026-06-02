import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { insightsForUser } from "@/lib/tasks/insights";
import { requireUser } from "@/lib/tasks";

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

    const insights = await insightsForUser(user.id, workspaceId);
    return NextResponse.json({ insights });
  } catch (error) {
    return handleTaskError(error);
  }
}
