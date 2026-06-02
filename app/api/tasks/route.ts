import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { createTask, listTasks, requireUser } from "@/lib/tasks";
import {
  createTaskSchema,
  listTasksQuerySchema,
  type ListTasksQuery,
} from "@/lib/validations/task";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = listTasksQuerySchema.parse(params) as ListTasksQuery;
    const tasks = await listTasks(user.id, query);
    return NextResponse.json({ tasks });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createTaskSchema.parse(await request.json());
    const task = await createTask(user.id, body);
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return handleTaskError(error);
  }
}
