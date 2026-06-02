import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { reorderTasks, requireUser } from "@/lib/tasks";
import { reorderTasksSchema } from "@/lib/validations/task";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = reorderTasksSchema.parse(await request.json());
    const tasks = await reorderTasks(user.id, body);
    return NextResponse.json({ tasks });
  } catch (error) {
    return handleTaskError(error);
  }
}
