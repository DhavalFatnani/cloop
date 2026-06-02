import { z } from "zod";

export const createUrlAttachmentSchema = z.object({
  url: z.string().trim().url().max(2048),
});

export const linkPreviewRequestSchema = z.object({
  url: z.string().trim().url().max(2048),
});

export type CreateUrlAttachmentInput = z.infer<typeof createUrlAttachmentSchema>;
export type LinkPreviewRequestInput = z.infer<typeof linkPreviewRequestSchema>;
