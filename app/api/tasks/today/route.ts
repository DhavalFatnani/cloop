import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { listTodayTasks, requireUser } from "@/lib/tasks";
import { scheduledTasksQuerySchema } from "@/lib/validations/scheduling";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = scheduledTasksQuerySchema.parse(params);
    const result = await listTodayTasks(user.id, query);
    return NextResponse.json(result);
  } catch (error) {
    return handleTaskError(error);
  }
}
