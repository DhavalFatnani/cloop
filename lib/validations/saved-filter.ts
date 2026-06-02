import { z } from "zod";
import { savedFilterQuerySchema } from "@/lib/validations/task-filter";

export const createSavedFilterSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  query: savedFilterQuerySchema,
});

export const updateSavedFilterSchema = createSavedFilterSchema
  .omit({ workspaceId: true })
  .partial();

export const reorderSavedFiltersSchema = z.object({
  workspaceId: z.string().uuid(),
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        position: z.number(),
      }),
    )
    .min(1),
});

export type CreateSavedFilterInput = z.infer<typeof createSavedFilterSchema>;
export type UpdateSavedFilterInput = z.infer<typeof updateSavedFilterSchema>;
export type ReorderSavedFiltersInput = z.infer<typeof reorderSavedFiltersSchema>;
