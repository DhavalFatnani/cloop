# Cloop

Personal AI-native task manager — organize work across workspaces, capture tasks in plain language, and let AI (in-app or via MCP) read and act on your tasks.

See [docs/Todo_app_mvp.md](docs/Todo_app_mvp.md) for the full MVP spec and [docs/design_system.md](docs/design_system.md) for UI/UX standards.

## Features (MVP)

- **Workspaces & projects** — inbox, sections, sub-projects, list/board/calendar views
- **Scheduling** — due dates, deadlines, recurrence (RRULE), Today/Upcoming views
- **Labels & filters** — saved smart views, full-text search
- **Natural-language capture** — quick-add parses dates, priority, labels (Claude Haiku)
- **In-app assistant** — conversational agent with tool use (Claude Sonnet), open with **⌘⇧A**
- **MCP server** — same task tools for Claude Desktop and other external agents
- **Personalization** — light/dark/system theme, accent colors (Settings)

## Stack

Next.js (App Router) · Tailwind + shadcn/ui · Neon Postgres · Neon Auth · Drizzle · Zod · TanStack Query · Zustand · Motion · Anthropic SDK · MCP SDK

## Getting started

```bash
cp .env.example .env.local
# Fill in DATABASE_URL, NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET
# Optional: ANTHROPIC_API_KEY for quick-add parsing and the in-app assistant

pnpm install
pnpm db:migrate
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Neon pooled Postgres connection string |
| `NEON_AUTH_BASE_URL` | Yes | Neon Auth endpoint |
| `NEON_AUTH_COOKIE_SECRET` | Yes | Session cookie secret (32+ chars) |
| `ANTHROPIC_API_KEY` | No | Enables AI quick-add parsing and in-app assistant |
| `CLOOP_MCP_TOKEN` | No | MCP server only — create in Settings → MCP |
| `CLOOP_TZ_OFFSET` | No | MCP server timezone offset (minutes from UTC) |

## Project layout

```
app/              UI (App Router) + API route handlers
components/       React components (app shell, tasks, UI primitives)
hooks/            Client data hooks (TanStack Query)
lib/db/           Drizzle schema — only place that touches Postgres
lib/tasks/        Domain logic (UI, AI, and MCP all call this)
lib/ai/           Anthropic client, assistant, tool schemas + executor
lib/mcp/          MCP token auth + tool registration
lib/auth/         Neon Auth server + client
mcp-server/       Standalone stdio MCP server (Phase 10)
docs/             MVP spec, design system
drizzle/          SQL migrations
```

**Key principle:** the UI, in-app assistant, and MCP server all call `/lib/tasks` — no duplicated business logic.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start dev server |
| `pnpm build` | Production build |
| `pnpm start` | Run production server |
| `pnpm lint` | ESLint |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:pull` | Introspect DB (e.g. `neon_auth` schema) |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm mcp` | Start MCP server (requires `CLOOP_MCP_TOKEN`) |

## In-app assistant

Open the assistant panel via the header button, **⌘⇧A**, or the command palette (**⌘⇧K** → Open assistant). Requires `ANTHROPIC_API_KEY`.

The assistant can list, create, update, reschedule, and complete tasks using the same tool layer as MCP. Replies render as markdown in the chat panel.

## MCP server

External AI clients manage your tasks via the [Model Context Protocol](https://modelcontextprotocol.io).

1. Apply migrations: `pnpm db:migrate`
2. Sign in → **Settings → MCP integration** → create a token
3. Run:

```bash
CLOOP_MCP_TOKEN=cloop_... pnpm mcp
```

See [mcp-server/README.md](mcp-server/README.md) for Claude Desktop config, available tools, and security notes.

## Neon branch per build phase

Use an isolated Neon branch while developing so migrations never touch production:

```bash
# Install Neon CLI: https://neon.com/docs/reference/neon-cli
neonctl branches create --name phase-1-schema
neonctl connection-string phase-1-schema   # paste into .env.local as DATABASE_URL
```

After review, apply the migration to main and delete the branch:

```bash
neonctl branches delete phase-1-schema
```

## Keyboard shortcuts

| Shortcut | Action |
|----------|--------|
| ⌘K | Quick add task |
| ⌘⇧K | Command palette |
| ⌘⇧A | Open assistant |
