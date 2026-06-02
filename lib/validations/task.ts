import { z } from "zod";
import {
  parseCsvNumbers,
  parseCsvUuids,
  taskEnergySchema,
  taskSortBySchema,
  taskSortOrderSchema,
} from "@/lib/validations/task-shared";

export { taskEnergySchema } from "@/lib/validations/task-shared";

export const createTaskSchema = z.object({
  workspaceId: z.string().uuid(),
  title: z.string().trim().min(1).max(500),
  projectId: z.string().uuid().nullable().optional(),
  sectionId: z.string().uuid().nullable().optional(),
  parentTaskId: z.string().uuid().nullable().optional(),
  description: z.string().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  dueHasTime: z.boolean().optional(),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  priority: z.number().int().min(1).max(4).optional(),
  estimatedMinutes: z.number().int().positive().nullable().optional(),
  energy: taskEnergySchema.nullable().optional(),
  recurrenceRule: z.string().trim().nullable().optional(),
  labelIds: z.array(z.string().uuid()).optional(),
});

export const updateTaskSchema = createTaskSchema
  .omit({ workspaceId: true })
  .partial();

export const listTasksQuerySchema = z.object({
  workspaceId: z.string().uuid(),
  projectId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  parentTaskId: z.string().uuid().optional(),
  inbox: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  includeCompleted: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  labelIds: z
    .string()
    .optional()
    .transform(parseCsvUuids),
  priorities: z
    .string()
    .optional()
    .transform(parseCsvNumbers),
  energy: taskEnergySchema.optional(),
  dueAfter: z.string().optional(),
  dueBefore: z.string().optional(),
  deadlineAfter: z.string().optional(),
  deadlineBefore: z.string().optional(),
  search: z.string().trim().max(200).optional(),
  sortBy: taskSortBySchema.optional(),
  sortOrder: taskSortOrderSchema.optional(),
  savedFilterId: z.string().uuid().optional(),
  limit: z
    .string()
    .optional()
    .transform((value) => (value ? Number.parseInt(value, 10) : undefined)),
  offset: z
    .string()
    .optional()
    .transform((value) => (value ? Number.parseInt(value, 10) : undefined)),
});

export const reorderTasksSchema = z.object({
  workspaceId: z.string().uuid(),
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        position: z.number(),
        sectionId: z.string().uuid().nullable().optional(),
      }),
    )
    .min(1),
});

export const completeTaskSchema = z.object({
  isCompleted: z.boolean(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = {
  workspaceId: string;
  projectId?: string;
  sectionId?: string;
  parentTaskId?: string;
  inbox?: boolean;
  includeCompleted?: boolean;
  labelIds?: string[];
  priorities?: number[];
  energy?: "low" | "medium" | "high";
  dueAfter?: string;
  dueBefore?: string;
  deadlineAfter?: string;
  deadlineBefore?: string;
  search?: string;
  sortBy?: "position" | "dueDate" | "priority" | "createdAt";
  sortOrder?: "asc" | "desc";
  savedFilterId?: string;
  limit?: number;
  offset?: number;
};
export type ReorderTasksInput = z.infer<typeof reorderTasksSchema>;
export type CompleteTaskInput = z.infer<typeof completeTaskSchema>;
