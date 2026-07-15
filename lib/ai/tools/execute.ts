import { ASSISTANT_TOOL_SCHEMAS } from "@/lib/ai/tools/definitions";
import { dispatchAssistantTool } from "@/lib/ai/tools/dispatch";

export type AssistantToolContext = {
  userId: string;
  workspaceId: string;
  workspaceName: string;
  tzOffset: number;
  asOf: string;
};

export async function executeAssistantTool(
  context: AssistantToolContext,
  name: string,
  input: unknown,
): Promise<unknown> {
  const schema = ASSISTANT_TOOL_SCHEMAS.get(name);
  if (!schema) {
    return { error: `Unknown tool: ${name}` };
  }

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid tool input", details: parsed.error.flatten() };
  }

  try {
    return await dispatchAssistantTool(context, name, parsed.data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Tool execution failed";
    return { error: message };
  }
}
