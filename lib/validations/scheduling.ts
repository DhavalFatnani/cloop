import { z } from "zod";

export const scheduledTasksQuerySchema = z.object({
  workspaceId: z.string().uuid(),
  asOf: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  tzOffset: z
    .string()
    .optional()
    .transform((value) => (value ? Number.parseInt(value, 10) : 0)),
});

export const rescheduleTaskSchema = z.object({
  workspaceId: z.string().uuid(),
  taskId: z.string().uuid(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tzOffset: z.number().int(),
});

export type ScheduledTasksQuery = z.infer<typeof scheduledTasksQuerySchema>;
export type RescheduleTaskInput = z.infer<typeof rescheduleTaskSchema>;

export type ScheduledTaskGroup = {
  dateKey: string;
  label: string;
  tasks: import("@/lib/task-types").TaskWithLabels[];
};

export type TodayTasksResult = {
  overdue: import("@/lib/task-types").TaskWithLabels[];
  today: import("@/lib/task-types").TaskWithLabels[];
  /** Incomplete tasks due today or overdue that were completed today */
  completedTodayCount: number;
};

export type UpcomingTasksResult = {
  days: ScheduledTaskGroup[];
};
