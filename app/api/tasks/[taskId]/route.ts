import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import {
  deleteTask,
  getTask,
  requireUser,
  updateTask,
} from "@/lib/tasks";
import { updateTaskSchema } from "@/lib/validations/task";

type RouteContext = {
  params: Promise<{ taskId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { taskId } = await context.params;
    const task = await getTask(user.id, taskId);
    return NextResponse.json({ task });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { taskId } = await context.params;
    const body = updateTaskSchema.parse(await request.json());
    const task = await updateTask(user.id, taskId, body);
    return NextResponse.json({ task });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { taskId } = await context.params;
    await deleteTask(user.id, taskId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleTaskError(error);
  }
}
