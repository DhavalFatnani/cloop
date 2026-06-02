import { z } from "zod";

export const PROJECT_ICONS = [
  "folder",
  "briefcase",
  "home",
  "star",
  "heart",
  "book",
  "code",
  "rocket",
  "target",
  "zap",
] as const;

export const PROJECT_COLORS = [
  "teal",
  "blue",
  "amber",
  "rose",
  "violet",
  "slate",
  "orange",
  "lime",
] as const;

export type ProjectIcon = (typeof PROJECT_ICONS)[number];
export type ProjectColor = (typeof PROJECT_COLORS)[number];

export const projectIconSchema = z.enum(PROJECT_ICONS);
export const projectColorSchema = z.enum(PROJECT_COLORS);
export const projectDefaultViewSchema = z.enum(["list", "board", "calendar"]);

export type ProjectDefaultView = z.infer<typeof projectDefaultViewSchema>;

export const createProjectSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  parentProjectId: z.string().uuid().nullable().optional(),
  icon: projectIconSchema.optional(),
  color: projectColorSchema.optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  icon: projectIconSchema.nullable().optional(),
  color: projectColorSchema.nullable().optional(),
  isArchived: z.boolean().optional(),
  parentProjectId: z.string().uuid().nullable().optional(),
  defaultView: projectDefaultViewSchema.optional(),
});

export const reorderProjectsSchema = z.object({
  workspaceId: z.string().uuid(),
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        position: z.number(),
        parentProjectId: z.string().uuid().nullable(),
      }),
    )
    .min(1),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ReorderProjectsInput = z.infer<typeof reorderProjectsSchema>;

export const createSectionSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export const updateSectionSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
});

export const reorderSectionsSchema = z.object({
  projectId: z.string().uuid(),
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        position: z.number(),
      }),
    )
    .min(1),
});

export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type UpdateSectionInput = z.infer<typeof updateSectionSchema>;
export type ReorderSectionsInput = z.infer<typeof reorderSectionsSchema>;
