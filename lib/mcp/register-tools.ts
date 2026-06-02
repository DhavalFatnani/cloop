import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AssistantToolContext } from "@/lib/ai/tools/execute";
import { executeAssistantTool } from "@/lib/ai/tools/execute";
import { ASSISTANT_TOOL_DEFS } from "@/lib/ai/tools/definitions";
import { calendarDateKey } from "@/lib/scheduling/dates";
import { getWorkspace } from "@/lib/tasks/workspaces";
import { z } from "zod";

export function toolResultText(result: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

export function registerAssistantTools(
  server: McpServer,
  getContext: () => AssistantToolContext,
) {
  for (const tool of ASSISTANT_TOOL_DEFS) {
    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: tool.schema,
      },
      async (args) => {
        const result = await executeAssistantTool(getContext(), tool.name, args);
        return toolResultText(result);
      },
    );
  }

  server.registerTool(
    "switch_workspace",
    {
      description:
        "Switch the active workspace for subsequent tool calls. Use list_workspaces first to find ids.",
      inputSchema: z.object({
        workspaceId: z.string().uuid(),
      }),
    },
    async (args) => {
      const context = getContext();
      const workspace = await getWorkspace(
        context.userId,
        args.workspaceId as string,
      );
      context.workspaceId = workspace.id;
      context.workspaceName = workspace.name;
      return toolResultText({
        activeWorkspaceId: workspace.id,
        name: workspace.name,
      });
    },
  );
}

export function buildInitialToolContext(
  session: { userId: string; defaultWorkspaceId: string },
  workspaceName: string,
): AssistantToolContext {
  const tzOffset = Number.parseInt(process.env.CLOOP_TZ_OFFSET ?? "0", 10);
  const asOf = calendarDateKey(new Date(), tzOffset);
  return {
    userId: session.userId,
    workspaceId: session.defaultWorkspaceId,
    workspaceName,
    tzOffset,
    asOf,
  };
}
