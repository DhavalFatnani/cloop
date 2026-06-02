import { asc, eq } from "drizzle-orm";
import { db, reminders, type Reminder } from "@/lib/db";
import type { CreateReminderInput } from "@/lib/validations/reminder";
import { NotFoundError } from "@/lib/tasks/errors";
import { requireTaskAccess } from "@/lib/tasks/tasks";
import { cancelReminderDelivery, enqueueReminderDelivery } from "./delivery";

export async function listRemindersForTask(
  userId: string,
  taskId: string,
): Promise<Reminder[]> {
  await requireTaskAccess(userId, taskId);

  return db
    .select()
    .from(reminders)
    .where(eq(reminders.taskId, taskId))
    .orderBy(asc(reminders.remindAt), asc(reminders.createdAt));
}

export async function createReminder(
  userId: string,
  input: CreateReminderInput,
): Promise<Reminder> {
  await requireTaskAccess(userId, input.taskId);

  const [reminder] = await db
    .insert(reminders)
    .values({
      taskId: input.taskId,
      remindAt: input.remindAt ? new Date(input.remindAt) : null,
      relativeOffsetMinutes: input.relativeOffsetMinutes ?? null,
    })
    .returning();

  await enqueueReminderDelivery(reminder);
  return reminder;
}

export async function deleteReminder(
  userId: string,
  reminderId: string,
): Promise<void> {
  const [existing] = await db
    .select()
    .from(reminders)
    .where(eq(reminders.id, reminderId))
    .limit(1);

  if (!existing) {
    throw new NotFoundError("Reminder not found");
  }

  await requireTaskAccess(userId, existing.taskId);
  await db.delete(reminders).where(eq(reminders.id, reminderId));
  await cancelReminderDelivery(reminderId);
}
