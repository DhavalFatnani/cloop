import type { Reminder } from "@/lib/db";

/**
 * Stub delivery hook for v1.1 push notifications.
 */
export async function enqueueReminderDelivery(reminder: Reminder): Promise<void> {
  if (process.env.NODE_ENV === "development") {
    console.debug("[reminders] delivery stub queued", {
      id: reminder.id,
      taskId: reminder.taskId,
      remindAt: reminder.remindAt?.toISOString() ?? null,
      relativeOffsetMinutes: reminder.relativeOffsetMinutes,
    });
  }
}

export async function cancelReminderDelivery(reminderId: string): Promise<void> {
  void reminderId;
  // v1.1: cancel scheduled push
}
