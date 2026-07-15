import { z } from "zod";
import { savedFilterQuerySchema } from "@/lib/validations/task-filter";
import { taskEnergySchema, taskSortBySchema, taskSortOrderSchema } from "@/lib/validations/task-shared";
import { projectColorSchema, projectDefaultViewSchema, projectIconSchema } from "@/lib/validations/project";
import { labelColorSchema } from "@/lib/validations/label";

export const listTasksToolSchema = z.object({
  inbox: z.boolean().optional(),
  projectId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  parentTaskId: z.string().uuid().optional(),
  labelNames: z.array(z.string().trim().min(1)).optional(),
  priorities: z.array(z.number().int().min(1).max(4)).optional(),
  energy: taskEnergySchema.optional(),
  search: z.string().trim().max(200).optional(),
  includeCompleted: z.boolean().optional(),
  dueBefore: z.string().optional(),
  dueAfter: z.string().optional(),
  sortBy: taskSortBySchema.optional(),
  sortOrder: taskSortOrderSchema.optional(),
  limit: z.number().int().min(1).max(50).optional(),
});

export const getTaskToolSchema = z.object({
  taskId: z.string().uuid(),
});

export const createTaskToolSchema = z.object({
  title: z.string().trim().min(1).max(500),
  projectId: z.string().uuid().nullable().optional(),
  sectionId: z.string().uuid().nullable().optional(),
  parentTaskId: z.string().uuid().nullable().optional(),
  description: z.string().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  priority: z.number().int().min(1).max(4).optional(),
  estimatedMinutes: z.number().int().positive().nullable().optional(),
  energy: taskEnergySchema.nullable().optional(),
  labelNames: z.array(z.string().trim().min(1)).optional(),
});

export const updateTaskToolSchema = z.object({
  taskId: z.string().uuid(),
  title: z.string().trim().min(1).max(500).optional(),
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
  projectId: z.string().uuid().nullable().optional(),
  sectionId: z.string().uuid().nullable().optional(),
  labelNames: z.array(z.string().trim().min(1)).optional(),
});

export const completeTaskToolSchema = z.object({
  taskId: z.string().uuid(),
  isCompleted: z.boolean(),
});

export const deleteTaskToolSchema = z.object({
  taskId: z.string().uuid(),
  confirmed: z.boolean(),
});

export const moveTaskToolSchema = z.object({
  taskId: z.string().uuid(),
  projectId: z.string().uuid().nullable().optional(),
  sectionId: z.string().uuid().nullable().optional(),
  toInbox: z.boolean().optional(),
});

export const rescheduleTaskToolSchema = z.object({
  taskId: z.string().uuid(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const bulkRescheduleToolSchema = z.object({
  taskIds: z.array(z.string().uuid()).min(1).max(30),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const listProjectsToolSchema = z.object({
  includeArchived: z.boolean().optional(),
});

export const createProjectToolSchema = z.object({
  name: z.string().trim().min(1).max(100),
  parentProjectId: z.string().uuid().nullable().optional(),
  icon: projectIconSchema.optional(),
  color: projectColorSchema.optional(),
});

export const getProjectToolSchema = z.object({
  projectId: z.string().uuid(),
});

export const updateProjectToolSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().trim().min(1).max(100).optional(),
  parentProjectId: z.string().uuid().nullable().optional(),
  icon: projectIconSchema.nullable().optional(),
  color: projectColorSchema.nullable().optional(),
  isArchived: z.boolean().optional(),
  defaultView: projectDefaultViewSchema.optional(),
});

export const deleteProjectToolSchema = z.object({
  projectId: z.string().uuid(),
  confirmed: z.boolean(),
});

export const listSectionsToolSchema = z.object({
  projectId: z.string().uuid(),
});

export const createSectionToolSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
});

export const updateSectionToolSchema = z.object({
  sectionId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
});

export const deleteSectionToolSchema = z.object({
  sectionId: z.string().uuid(),
  confirmed: z.boolean(),
});

export const createLabelToolSchema = z.object({
  name: z.string().trim().min(1).max(50),
  color: labelColorSchema.optional(),
});

export const updateLabelToolSchema = z.object({
  labelId: z.string().uuid(),
  name: z.string().trim().min(1).max(50).optional(),
  color: labelColorSchema.optional(),
});

export const deleteLabelToolSchema = z.object({
  labelId: z.string().uuid(),
  confirmed: z.boolean(),
});

export const createWorkspaceToolSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export const updateWorkspaceToolSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
});

export const deleteWorkspaceToolSchema = z.object({
  workspaceId: z.string().uuid(),
  confirmed: z.boolean(),
});

export const listUpcomingToolSchema = z.object({
  workspaceId: z.string().uuid().optional(),
});

export const reorderTasksToolSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        position: z.number(),
        sectionId: z.string().uuid().nullable().optional(),
      }),
    )
    .min(1)
    .max(100),
});

export const listSavedFiltersToolSchema = z.object({});

export const createSavedFilterToolSchema = z.object({
  name: z.string().trim().min(1).max(80),
  query: savedFilterQuerySchema,
});

export const updateSavedFilterToolSchema = z.object({
  filterId: z.string().uuid(),
  name: z.string().trim().min(1).max(80).optional(),
  query: savedFilterQuerySchema.optional(),
});

export const deleteSavedFilterToolSchema = z.object({
  filterId: z.string().uuid(),
  confirmed: z.boolean(),
});

export const listRemindersToolSchema = z.object({
  taskId: z.string().uuid(),
});

export const createReminderToolSchema = z
  .object({
    taskId: z.string().uuid(),
    remindAt: z.string().datetime().nullable().optional(),
    relativeOffsetMinutes: z.number().int().positive().nullable().optional(),
  })
  .refine(
    (value) => Boolean(value.remindAt) || value.relativeOffsetMinutes != null,
    { message: "Provide remindAt or relativeOffsetMinutes" },
  );

export const deleteReminderToolSchema = z.object({
  reminderId: z.string().uuid(),
  confirmed: z.boolean(),
});

export const listTaskAttachmentsToolSchema = z.object({
  taskId: z.string().uuid(),
});

export const addUrlAttachmentToolSchema = z.object({
  taskId: z.string().uuid(),
  url: z.string().url(),
});

export const deleteTaskAttachmentToolSchema = z.object({
  taskId: z.string().uuid(),
  attachmentId: z.string().uuid(),
  confirmed: z.boolean(),
});

export const listLabelsToolSchema = z.object({});

export const searchTasksToolSchema = z.object({
  query: z.string().trim().min(1).max(200),
  limit: z.number().int().min(1).max(30).optional(),
});

export const listTodayToolSchema = z.object({
  workspaceId: z.string().uuid().optional(),
});

export const listWorkspacesToolSchema = z.object({});

export type ListTasksToolInput = z.infer<typeof listTasksToolSchema>;
export type GetTaskToolInput = z.infer<typeof getTaskToolSchema>;
export type CreateTaskToolInput = z.infer<typeof createTaskToolSchema>;
export type UpdateTaskToolInput = z.infer<typeof updateTaskToolSchema>;
export type CompleteTaskToolInput = z.infer<typeof completeTaskToolSchema>;
export type DeleteTaskToolInput = z.infer<typeof deleteTaskToolSchema>;
export type MoveTaskToolInput = z.infer<typeof moveTaskToolSchema>;
export type RescheduleTaskToolInput = z.infer<typeof rescheduleTaskToolSchema>;
export type BulkRescheduleToolInput = z.infer<typeof bulkRescheduleToolSchema>;
