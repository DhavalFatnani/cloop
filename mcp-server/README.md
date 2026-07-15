# Cloop MCP Server

Standalone [Model Context Protocol](https://modelcontextprotocol.io) server that exposes the same task tools as the in-app assistant. External agents (Claude Desktop, Cursor, etc.) can manage tasks, projects, sections, labels, workspaces, filters, reminders, and URL attachments.

All mutations go through `/lib/tasks` and `/lib/reminders` — zero duplicated business logic.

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

You should see **cloop** under MCP tools with **43 tools** (42 assistant tools + `switch_workspace`).

## Available tools

### Tasks
- `list_tasks`, `get_task`, `create_task`, `update_task`, `complete_task`, `delete_task`
- `move_task`, `reschedule_task`, `bulk_reschedule`, `reorder_tasks`
- `search_tasks`, `list_today_overdue`, `list_upcoming`

### Projects & sections
- `list_projects`, `get_project`, `create_project`, `update_project`, `delete_project`
- `list_sections`, `create_section`, `update_section`, `delete_section`

### Labels & workspaces
- `list_labels`, `create_label`, `update_label`, `delete_label`
- `list_workspaces`, `create_workspace`, `update_workspace`, `delete_workspace`
- `switch_workspace` — change active workspace for subsequent calls

### Saved filters, reminders, attachments
- `list_saved_filters`, `create_saved_filter`, `update_saved_filter`, `delete_saved_filter`
- `list_reminders`, `create_reminder`, `delete_reminder`
- `list_task_attachments`, `add_url_attachment`, `delete_task_attachment`

## Not exposed via MCP (app-only)

These exist in the web app but are intentionally omitted or limited for agents:

| Capability | Reason |
|------------|--------|
| File upload attachments | Requires browser multipart upload to Vercel Blob |
| `reorder_sections` / `reorder_projects` | Rare for agents; can add if needed |
| Quick Add natural-language parsing | Anthropic-powered UI feature |
| Profile / theme / account settings | User preferences, not task ops |
| Insights / analytics | Read-only dashboards |

## Security

- Tokens are hashed (SHA-256) in the database; the plain token is shown once at creation.
- Each token is scoped to a user and a default workspace.
- Revoke tokens anytime in Cloop Settings.
- Destructive tools require `confirmed: true` after explicit user confirmation in the agent conversation (`delete_task`, `delete_project`, `delete_section`, `delete_label`, `delete_workspace`, `delete_saved_filter`, `delete_reminder`, `delete_task_attachment`).

## Example prompts (Claude Desktop)

- "What's overdue in my tasks?"
- "Create a section called Backlog in my Website Redesign project."
- "Move everything due today to tomorrow."
- "Add a subtask called 'Review lease terms' to the lease renewal task."
- "Switch to my Work workspace and list open tasks."
- "Add a reminder 30 minutes before the standup task is due."
