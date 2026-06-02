import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { requireUser, rescheduleTask } from "@/lib/tasks";
import { rescheduleTaskSchema } from "@/lib/validations/scheduling";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = rescheduleTaskSchema.parse(await request.json());
    const task = await rescheduleTask(user.id, body);
    return NextResponse.json({ task });
  } catch (error) {
    return handleTaskError(error);
  }
}
