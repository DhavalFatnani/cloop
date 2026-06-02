/**
 * Smoke-test the Cloop MCP server over stdio (same launch path as Claude Desktop).
 *
 * Usage:
 *   CLOOP_MCP_TOKEN=cloop_... tsx --env-file=.env.local scripts/test-mcp.ts
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const token = process.env.CLOOP_MCP_TOKEN?.trim();
if (!token) {
  console.error("CLOOP_MCP_TOKEN is required.");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required (use --env-file=.env.local).");
  process.exit(1);
}

const transport = new StdioClientTransport({
  command: new URL("../mcp-server/claude-desktop.sh", import.meta.url).pathname,
  env: {
    ...process.env,
    CLOOP_MCP_TOKEN: token,
  } as Record<string, string>,
});

const client = new Client(
  { name: "cloop-mcp-test", version: "1.0.0" },
  { capabilities: {} },
);

async function main() {
  await client.connect(transport);

  const tools = await client.listTools();
  console.log(`\n✓ Connected — ${tools.tools.length} tools registered`);
  console.log(
    tools.tools.map((t) => t.name).sort().join(", "),
  );

  const workspaces = await client.callTool({
    name: "list_workspaces",
    arguments: {},
  });
  console.log("\n✓ list_workspaces");
  console.log(JSON.stringify(workspaces, null, 2));

  const today = await client.callTool({
    name: "list_today_overdue",
    arguments: {},
  });
  console.log("\n✓ list_today_overdue");
  console.log(JSON.stringify(today, null, 2));

  await client.close();
  console.log("\n✓ MCP smoke test passed");
}

main().catch((error) => {
  console.error("\n✗ MCP smoke test failed");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
