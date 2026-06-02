import { z } from "zod";
import {
  taskEnergySchema,
  taskSortBySchema,
  taskSortOrderSchema,
} from "@/lib/validations/task-shared";

/** Stored in saved_filters.query — reusable by AI later. */
export const savedFilterQuerySchema = z.object({
  projectIds: z.array(z.string().uuid()).optional(),
  labelIds: z.array(z.string().uuid()).optional(),
  priorities: z.array(z.number().int().min(1).max(4)).optional(),
  energy: taskEnergySchema.nullable().optional(),
  dueAfter: z.string().nullable().optional(),
  dueBefore: z.string().nullable().optional(),
  deadlineAfter: z.string().nullable().optional(),
  deadlineBefore: z.string().nullable().optional(),
  search: z.string().trim().max(200).nullable().optional(),
  inbox: z.boolean().optional(),
  includeCompleted: z.boolean().optional(),
  sortBy: taskSortBySchema.optional(),
  sortOrder: taskSortOrderSchema.optional(),
});

export type SavedFilterQuery = z.infer<typeof savedFilterQuerySchema>;

export type TaskFilterInput = SavedFilterQuery & {
  workspaceId: string;
  projectId?: string;
  sectionId?: string;
  parentTaskId?: string;
  /** Page size; clamped to MAX_TASK_LIMIT in queryTasks. */
  limit?: number;
  /** Row offset for pagination. */
  offset?: number;
};

export {
  parseCsvNumbers,
  parseCsvUuids,
  taskEnergySchema,
  taskSortBySchema,
  taskSortOrderSchema,
} from "@/lib/validations/task-shared";
