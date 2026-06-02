import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { getLabelTaskCounts, listLabels, requireUser } from "@/lib/tasks";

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

    const [labels, counts] = await Promise.all([
      listLabels(user.id, workspaceId),
      getLabelTaskCounts(user.id, workspaceId),
    ]);

    return NextResponse.json({
      labels: labels.map((label) => ({
        ...label,
        openTaskCount: counts.get(label.id) ?? 0,
      })),
    });
  } catch (error) {
    return handleTaskError(error);
  }
}
