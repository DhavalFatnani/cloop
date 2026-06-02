import { z } from "zod";

export const createReminderSchema = z
  .object({
    taskId: z.string().uuid(),
    remindAt: z.string().datetime().nullable().optional(),
    relativeOffsetMinutes: z.number().int().positive().nullable().optional(),
  })
  .refine(
    (value) =>
      Boolean(value.remindAt) || value.relativeOffsetMinutes != null,
    { message: "Provide remindAt or relativeOffsetMinutes" },
  );

export const deleteReminderSchema = z.object({
  reminderId: z.string().uuid(),
});

export type CreateReminderInput = z.infer<typeof createReminderSchema>;
