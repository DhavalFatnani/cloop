import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { createReminder, listRemindersForTask } from "@/lib/reminders";
import { requireUser } from "@/lib/tasks";
import { createReminderSchema } from "@/lib/validations/reminder";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const taskId = new URL(request.url).searchParams.get("taskId");

    if (!taskId) {
      return NextResponse.json({ error: "taskId is required" }, { status: 400 });
    }

    const reminders = await listRemindersForTask(user.id, taskId);
    return NextResponse.json({ reminders });
  } catch (error) {
    return handleTaskError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createReminderSchema.parse(await request.json());
    const reminder = await createReminder(user.id, body);
    return NextResponse.json({ reminder }, { status: 201 });
  } catch (error) {
    return handleTaskError(error);
  }
}
