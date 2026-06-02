import { z } from "zod";

export const LABEL_COLORS = [
  "teal",
  "blue",
  "amber",
  "rose",
  "violet",
  "slate",
  "orange",
  "lime",
] as const;

export type LabelColor = (typeof LABEL_COLORS)[number];

export const labelColorSchema = z.enum(LABEL_COLORS);

export const createLabelSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().trim().min(1).max(50),
  color: labelColorSchema.optional(),
});

export const updateLabelSchema = createLabelSchema
  .omit({ workspaceId: true })
  .partial();

export type CreateLabelInput = z.infer<typeof createLabelSchema>;
export type UpdateLabelInput = z.infer<typeof updateLabelSchema>;
