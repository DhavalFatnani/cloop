# Cloop MCP Server

Standalone [Model Context Protocol](https://modelcontextprotocol.io) server that exposes the same task tools as the in-app assistant. External agents (Claude Desktop, Cursor, etc.) can create, list, reschedule, and complete your tasks.

All mutations go through `/lib/tasks` — zero duplicated business logic.

## Prerequisites

1. Cloop running locally with `DATABASE_URL` in `.env.local`
2. An MCP API token from **Settings → MCP integration → New token**

## Run locally

```bash
# From the repo root — loads .env.local automatically
CLOOP_MCP_TOKEN=cloop_your_token_here pnpm mcp
```

Or export the token once:

```bash
export CLOOP_MCP_TOKEN=cloop_...
pnpm mcp
```

Optional env vars:

| Variable | Description |
|----------|-------------|
| `CLOOP_MCP_TOKEN` | Required. Token from Cloop settings. |
| `DATABASE_URL` | Required. Same Neon connection as the app. |
| `CLOOP_TZ_OFFSET` | Optional. Minutes from UTC (same as JS `getTimezoneOffset()`). Default `0`. |

Smoke test (stdio client, same launch path as Claude Desktop):

```bash
CLOOP_MCP_TOKEN=cloop_your_token_here pnpm test:mcp
```

## Claude Desktop

Claude Desktop does not reliably honor `cwd`, and `pnpm` prints non-JSON output to stdout — both break MCP stdio. Use the launch script instead.

Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (merge into your existing `preferences` block; do not replace the whole file):

```json
{
  "mcpServers": {
    "cloop": {
      "command": "/Users/you/Code/cloop/mcp-server/claude-desktop.sh",
      "env": {
        "CLOOP_MCP_TOKEN": "cloop_your_token_here",
        "DATABASE_URL": "postgresql://...",
        "CLOOP_TZ_OFFSET": "-330"
      }
    }
  }
}
```

Set `CLOOP_TZ_OFFSET` to `new Date().getTimezoneOffset()` from your browser console (optional; defaults to UTC).

Do **not** use `--env-file=.env.local` here — pass secrets via `env` instead. Fully quit Claude Desktop (Cmd+Q) after saving.

You should see **cloop** under MCP tools with 16 tools (15 task tools + `switch_workspace`).

## Available tools

Same as the in-app assistant:

- `list_tasks`, `get_task`, `create_task`, `update_task`, `complete_task`, `delete_task`
- `move_task`, `reschedule_task`, `bulk_reschedule`
- `list_projects`, `create_project`, `list_labels`, `search_tasks`
- `list_today_overdue`, `list_workspaces`
- `switch_workspace` — change active workspace for subsequent calls

## Security

- Tokens are hashed (SHA-256) in the database; the plain token is shown once at creation.
- Each token is scoped to a user and a default workspace.
- Revoke tokens anytime in Cloop Settings.
- `delete_task` requires `confirmed: true` after explicit user confirmation in the agent conversation.

## Example prompts (Claude Desktop)

- "What's overdue in my tasks?"
- "Move everything due today to tomorrow."
- "Add a subtask called 'Review lease terms' to the lease renewal task."
- "Switch to my Work workspace and list open tasks."
