/**
 * Cloop MCP server — exposes task tools to external AI clients (Claude Desktop, etc.).
 *
 * Run: pnpm mcp
 * Requires CLOOP_MCP_TOKEN and DATABASE_URL (via .env.local).
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  authenticateMcpToken,
  type McpSession,
} from "../lib/mcp/tokens.js";
import {
  buildInitialToolContext,
  registerAssistantTools,
} from "../lib/mcp/register-tools.js";
import type { AssistantToolContext } from "../lib/ai/tools/execute.js";
import { getWorkspace } from "../lib/tasks/workspaces.js";

function logError(message: string) {
  process.stderr.write(`${message}\n`);
}

async function main() {
  const plainToken = process.env.CLOOP_MCP_TOKEN?.trim();
  if (!plainToken) {
    logError("CLOOP_MCP_TOKEN is required. Create one in Cloop Settings → MCP.");
    process.exit(1);
  }

  if (!process.env.DATABASE_URL) {
    logError("DATABASE_URL is required.");
    process.exit(1);
  }

  const session: McpSession | null = await authenticateMcpToken(plainToken);
  if (!session) {
    logError("Invalid CLOOP_MCP_TOKEN.");
    process.exit(1);
  }

  const workspace = await getWorkspace(
    session.userId,
    session.defaultWorkspaceId,
  );

  const context: AssistantToolContext = buildInitialToolContext(
    session,
    workspace.name,
  );

  const server = new McpServer(
    { name: "cloop", version: "1.0.0" },
    {
      instructions: `Cloop personal task manager.

Authenticated user workspace: "${workspace.name}" (${workspace.id}).
Use switch_workspace to change workspace, list_workspaces to see all owned workspaces.
Use list_today_overdue, list_upcoming, list_tasks, and search_tasks before bulk mutations.
Projects use sections (list_sections, create_section). Tasks can live in inbox, projects, or as subtasks (parentTaskId).
Destructive tools require confirmed=true only after explicit user confirmation.`,
    },
  );

  registerAssistantTools(server, () => context);

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  logError(error instanceof Error ? error.message : "MCP server failed");
  process.exit(1);
});
