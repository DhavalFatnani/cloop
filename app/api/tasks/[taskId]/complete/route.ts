import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { completeTask, requireUser } from "@/lib/tasks";
import { completeTaskSchema } from "@/lib/validations/task";

type RouteContext = {
  params: Promise<{ taskId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { taskId } = await context.params;
    const body = completeTaskSchema.parse(await request.json());
    const task = await completeTask(user.id, taskId, body);
    return NextResponse.json({ task });
  } catch (error) {
    return handleTaskError(error);
  }
}
