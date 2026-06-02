import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { deleteTaskAttachment, requireUser } from "@/lib/tasks";

type RouteContext = {
  params: Promise<{ taskId: string; attachmentId: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { taskId, attachmentId } = await context.params;
    await deleteTaskAttachment(user.id, taskId, attachmentId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleTaskError(error);
  }
}
