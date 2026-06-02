import { z } from "zod";

export const createMcpTokenSchema = z.object({
  name: z.string().trim().min(1).max(80),
  defaultWorkspaceId: z.string().uuid(),
});

export type CreateMcpTokenInput = z.infer<typeof createMcpTokenSchema>;
