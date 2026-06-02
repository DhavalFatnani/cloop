import { NextResponse } from "next/server";
import { handleTaskError } from "@/lib/api/handle-error";
import { deleteReminder } from "@/lib/reminders";
import { requireUser } from "@/lib/tasks";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ reminderId: string }> },
) {
  try {
    const user = await requireUser();
    const { reminderId } = await context.params;
    await deleteReminder(user.id, reminderId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleTaskError(error);
  }
}
