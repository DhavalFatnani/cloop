import { z } from "zod";
import { taskEnergySchema } from "@/lib/validations/task-shared";

export const parseTaskRequestSchema = z.object({
  workspaceId: z.string().uuid(),
  input: z.string().trim().min(1).max(2000),
});

/** Raw structured output from Haiku before workspace resolution. */
export const aiParsedTaskSchema = z.object({
  title: z.string().trim().min(1).max(500),
  due_date: z.string().datetime().nullable(),
  due_has_time: z.boolean(),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  priority: z.number().int().min(1).max(4).nullable(),
  project_name: z.string().trim().nullable(),
  labels: z.array(z.string().trim().min(1)).max(20),
  recurrence_rule: z.string().trim().nullable(),
  estimated_minutes: z.number().int().positive().nullable(),
  energy: taskEnergySchema.nullable(),
});

export type ParseTaskRequest = z.infer<typeof parseTaskRequestSchema>;
export type AiParsedTask = z.infer<typeof aiParsedTaskSchema>;

export type ParsedTaskPreview = {
  title: string;
  dueDate: string | null;
  dueHasTime: boolean;
  deadline: string | null;
  priority: number;
  projectId: string | null;
  projectName: string | null;
  labelNames: string[];
  recurrenceRule: string | null;
  estimatedMinutes: number | null;
  energy: "low" | "medium" | "high" | null;
  usedAi: boolean;
  fallbackReason?: string;
};
