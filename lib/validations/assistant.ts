import { z } from "zod";

export const assistantMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(8000),
});

export const assistantRequestSchema = z.object({
  workspaceId: z.string().uuid(),
  messages: z.array(assistantMessageSchema).min(1).max(40),
  tzOffset: z.number().int().optional(),
  asOf: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export type AssistantMessage = z.infer<typeof assistantMessageSchema>;
export type AssistantRequest = z.infer<typeof assistantRequestSchema>;

export type AssistantStreamEvent =
  | { type: "text"; delta: string }
  | { type: "tool"; name: string; status: "running" | "done" | "error" }
  | { type: "error"; message: string }
  | { type: "done" };
