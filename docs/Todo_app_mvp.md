# MVP Spec & Cursor Build Plan — Personal AI-Native To-Do App

*Companion to the feature brief. This document defines the v1 (MVP) scope, the tech stack, the full data model, and a sequenced set of Cursor prompts to build it. Workflow: Claude is the architect/reviewer, Cursor is the builder.*

> **How to use this:** Work top to bottom. Each build phase has a ready-to-paste **Cursor prompt** and a **Claude review checkpoint** — paste the prompt into Cursor, let it build, then bring the diff back here for review before moving on.
>
> **Branch per phase:** Before starting a phase, create a Neon branch for it and point your local `DATABASE_URL` at that branch, so its migrations run in isolation and a bad migration never touches main:
> ```
> neonctl branches create --name phase-3-projects
> neonctl connection-string phase-3-projects   # paste this into .env as DATABASE_URL
> ```
> Once the phase passes review and its migration is applied to main, delete the branch (`neonctl branches delete phase-3-projects`). Wiring up the Vercel–Neon integration also gives every preview deployment its own branch automatically.

---

## 1. MVP definition & guardrails

**One-liner:** A personal, AI-native task manager where you organize work across multiple workspaces, capture tasks in plain language, and let an AI assistant (and any external AI agent) read and act on your tasks.

**The MVP must do three things well, and nothing else:**
1. Organize tasks in a clean Workspace → Project → Section hierarchy
2. Capture tasks via best-in-class natural-language input
3. Be controllable by AI — both an in-app assistant and external agents via MCP

**Explicit non-goals for v1** (deferred, so Cursor doesn't gold-plate): Pomodoro/focus timer, habit tracker, Eisenhower matrix, statistics/Karma/gamification, mood tracking, time-blocking UI, native mobile/desktop apps, third-party calendar sync, team collaboration/sharing, body-doubling. These are great — they're just not v1.

---

## 2. Organization hierarchy (the structural decision)

```
Workspace            top-level container ("Personal", "Work", "Studies")
  └─ Project         a list/board within a workspace
      └─ Project     optional nested sub-project (1–2 levels deep)
          └─ Section grouping inside a project ("Backlog", "This week")
              └─ Task
                  └─ Subtask
```

- **Workspace** — the new top level. Each user can have multiple. A workspace owns its own projects, labels, filters, and settings, and they don't bleed across workspaces. The UI has a workspace switcher; switching changes everything below it. Every account starts with one default workspace ("Personal").
- **Project** — a list or board inside a workspace. Supports light nesting (sub-projects) for hierarchy without becoming a folder maze.
- **Section** — named groupings inside a project.
- **Task / Subtask** — the core unit (full model in §5).
- **Inbox** — a per-workspace catch-all for tasks with no project yet.

This means almost every record carries a `workspace_id` for clean scoping and fast queries.

---

## 3. MVP feature scope (the cut)

**In scope — v1 core**
- Workspaces (multiple, switchable, default workspace on signup)
- Projects + nested sub-projects + sections
- Inbox per workspace
- Task model: title, notes, due date, deadline, priority (P1–P4), labels, subtasks, estimated duration, energy tag, basic recurrence, time-based reminders
- Natural-language quick add (the hero feature)
- Views: List, Today, Upcoming
- Labels, priorities, basic saved filters
- In-app conversational AI assistant (add / edit / reschedule / query by chat)
- MCP server exposing your tasks to external agents (the differentiator)
- Auth + cloud sync

**Fast-follow — v1.1**
- Board (Kanban) + Calendar views
- Location-based reminders + push notifications
- Themes / per-list backgrounds / basic custom fields
- "What should I do right now?" engine (uses energy + estimated duration already in the model)

**Deferred — v2+**
- Everything in the non-goals list above

---

## 4. Recommended tech stack

Opinionated, modern, and something Cursor builds extremely well. Adjust if you have strong preferences, but this is the path of least resistance.

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (latest stable, App Router) + TypeScript** | Full-stack in one repo; Cursor handles it fluently; web-first now, wrappable later |
| Styling/UI | **Tailwind CSS + shadcn/ui** | Fast, consistent, highly themeable (sets up personalization) |
| Database | **Neon (serverless Postgres)** | Serverless Postgres with scale-to-zero, autoscaling, and the `@neondatabase/serverless` driver; instant DB branching lets you test each build phase's migrations safely |
| Auth | **Neon Auth** | Managed auth with users + sessions stored in your own Postgres, so `profiles` can foreign-key to them (alternatives: Clerk for the most polished drop-in, or Auth.js for fully open/self-hosted) |
| ORM | **Drizzle** | Type-safe, lightweight, great migrations (Prisma is the friendlier alternative if you prefer) |
| Validation | **Zod** | One schema reused for forms, API, and AI structured output |
| Server state | **TanStack Query** | Caching, optimistic updates, and cross-device sync via refetch (Neon has no built-in realtime — true live sync is a later add) |
| Client state | **Zustand** | Light UI state (active workspace, panels) |
| AI | **`@anthropic-ai/sdk`** — Haiku 4.5 for parsing, Sonnet 4.6 for the agent | Cheapest/fastest for extraction; best price-to-quality for reasoning + tool use |
| Agent interop | **`@modelcontextprotocol/sdk`** (MCP server) | Lets Claude and other agents drive your tasks |
| Dates/recurrence | **date-fns + rrule + chrono-node** | Recurrence rules + a fast local date-parse fallback before hitting the LLM |
| Hosting | **Vercel + Supabase Cloud** | One-click deploy, free tiers cover personal use |

> Cursor should always pull current versions and APIs from the official docs — Next.js, Neon, Neon Auth, and especially the Anthropic SDK (https://docs.claude.com/en/api/overview) and MCP SDK — rather than relying on memorized snippets. Model IDs to use: `claude-haiku-4-5-20251001` (parsing) and `claude-sonnet-4-6` (agent); verify the latest on docs.claude.com before shipping.

---

## 5. Data model (source of truth for Cursor)

Postgres (Neon) via Drizzle. Workspace ownership is enforced in the application layer — every query in /lib/tasks filters by the authenticated user's workspaces (Postgres RLS via Neon Auth is optional later hardening, not required for v1).

**profiles** — `id (uuid, references the Neon Auth user id), display_name, created_at, settings (jsonb)`

**workspaces** — `id (uuid), owner_id (uuid → profiles), name, icon, color, is_default (bool), position (int), settings (jsonb), created_at`

**projects** — `id, workspace_id (→ workspaces), parent_project_id (→ projects, nullable), name, icon, color, default_view (enum: list|board|calendar), position, is_archived (bool), created_at`

**sections** — `id, project_id (→ projects), name, position, created_at`

**tasks** —
`id, workspace_id (→ workspaces), project_id (→ projects, nullable = inbox), section_id (→ sections, nullable), parent_task_id (→ tasks, nullable = subtask), title, description (text), due_date (timestamptz, nullable), due_has_time (bool, default false), deadline (date, nullable), priority (smallint 1–4, default 4), estimated_minutes (int, nullable), energy (enum: low|medium|high, nullable), recurrence_rule (text RRULE, nullable), is_completed (bool, default false), completed_at (timestamptz, nullable), position, created_at, updated_at`

**labels** — `id, workspace_id (→ workspaces), name, color`

**task_labels** — `task_id (→ tasks), label_id (→ labels)` (composite PK)

**reminders** — `id, task_id (→ tasks), remind_at (timestamptz, nullable), relative_offset_minutes (int, nullable), created_at`

**saved_filters** — `id, workspace_id (→ workspaces), name, query (jsonb), position, created_at`

> Notes for the builder: `due_date` is *when you plan to do it*; `deadline` is the *hard due date* (keep them separate — this is intentional). `position` columns are fractional/float or large-gap integers for cheap drag-reordering. Cascade deletes down the tree. `workspace_id` is denormalized onto tasks for fast scoping even though it's derivable through the project.

---

## 6. Architecture overview

```
Next.js app (Vercel)
├─ /app            UI (App Router, RSC + client components, shadcn)
├─ /app/api        REST-ish route handlers — the single task API
├─ /lib/db         Drizzle schema + queries (the ONLY place that touches Postgres)
├─ /lib/ai         Anthropic calls: NL parser (Haiku) + agent (Sonnet, tool-calling)
├─ /lib/tasks      Domain logic (create/update/complete/recurrence) — UI, AI, and MCP all call THIS
└─ mcp-server/     Standalone MCP server importing /lib/tasks → external agents

Neon: serverless Postgres (data) + instant branching for dev/preview
Neon Auth: users + sessions (stored in Postgres)
Sync: TanStack Query (optimistic + refetch) — realtime deferred
```

**Key principle:** all three entry points — the UI, the in-app AI assistant, and the MCP server — call the *same* `/lib/tasks` domain functions. No duplicated business logic. This is what makes the app genuinely AI-native instead of bolting AI on top.

---

## 7. Build phases & Cursor prompts

Phases 0–7 produce a usable daily-driver. Phases 8–10 complete the vision. If AI-native is your top priority, you can pull Phases 9–10 forward right after Phase 5.

---

### Phase 0 — Scaffold + project rules

**Goal:** Repo, stack, and a Cursor rules file so every later prompt stays consistent.

**Cursor prompt:**
```
Set up a new Next.js project (latest stable, App Router, TypeScript, ESLint) with
Tailwind CSS and shadcn/ui initialized. Add and configure: Drizzle ORM with a
Postgres driver, Zod, TanStack Query (with a provider in the root layout), and
Zustand. Configure the Neon serverless driver (@neondatabase/serverless) with Drizzle, and set up Neon Auth for both server and browser. Create an .env.example documenting DATABASE_URL
(Neon pooled connection string), your Neon Auth keys, and ANTHROPIC_API_KEY.
Also install the Neon CLI (neonctl) and add a short README section showing how to create a
per-phase branch and point DATABASE_URL at its connection string.

Then create a project rules file (.cursor/rules/project.mdc) stating:
- Stack: Next.js App Router + TS, Tailwind + shadcn, Neon (serverless Postgres) + Neon Auth,
  Drizzle, Zod, TanStack Query, Zustand, Anthropic SDK, MCP SDK.
- All database access goes through /lib/db. All task business logic goes through
  /lib/tasks and nowhere else (UI, AI, and MCP all call /lib/tasks).
- Strict TypeScript, no `any`. Validate all external input with Zod.
- Workspace scoping is enforced in /lib/tasks at the application layer: every query filters
  by the authenticated user's workspaces. (Optional later: Postgres RLS via Neon Auth.)
- The data model in todo-app-mvp-and-cursor-plan.md §5 is the source of truth.
Give me the folder structure and confirm the dev server runs.
```
**Claude reviews:** folder structure, rules file, that providers are wired correctly.

---

### Phase 1 — Database schema & migrations

**Goal:** The full data model from §5, with RLS.

**Cursor prompt:**
```
Implement the complete Drizzle schema in /lib/db/schema.ts for these tables exactly
as specified: profiles, workspaces, projects (with self-referential parent_project_id),
sections, tasks (with self-referential parent_task_id, plus workspace_id, project_id,
section_id, due_date, due_has_time, deadline, priority, estimated_minutes, energy enum,
recurrence_rule, is_completed, completed_at, position, timestamps), labels, task_labels
(composite PK), reminders, saved_filters. Use the field names and nullability from the
spec. Add foreign keys with cascade deletes down the tree. Generate the migration.
Enforce workspace ownership in the /lib/tasks data-access layer: every read/write filters
by the authenticated user's workspaces, so no row is reachable outside the user's workspaces.
Create a default "Personal" workspace on first sign-in (app-side, when a profile is first
created). Optional later hardening: add Postgres RLS policies wired to Neon Auth's JWT.
```
**Claude reviews:** FK directions, cascade behavior, RLS policy correctness, the default-workspace logic.

---

### Phase 2 — Auth + app shell + workspace switcher

**Goal:** Login, the main layout, and switching between workspaces.

**Cursor prompt:**
```
Add authentication with Neon Auth (sign up, log in, log out) with protected routes — unauthenticated
users go to /login. On first sign-up, ensure a default "Personal" workspace exists.
Build the main app shell: a left sidebar + main content area using shadcn. At the top of
the sidebar add a WORKSPACE SWITCHER (dropdown listing the user's workspaces with create/
rename/delete). Selecting a workspace sets it as active in a Zustand store, and ALL data
shown below is scoped to that workspace_id. Persist the active workspace across reloads.
Below the switcher, scaffold (empty for now) sections for: Inbox, Today, Upcoming, and a
Projects tree. Use TanStack Query for all data fetching.
```
**Claude reviews:** auth flow, that workspace scoping is enforced everywhere (not just UI), store persistence.

---

### Phase 3 — Projects, sub-projects & sections

**Goal:** The project tree inside a workspace.

**Cursor prompt:**
```
Implement project and section management within the active workspace. Add /lib/tasks
functions and /app/api routes for CRUD on projects (including nested sub-projects via
parent_project_id, max 2 levels) and sections. In the sidebar, render the projects as a
collapsible tree with drag-to-reorder (update the position column) and a right-click/▾
menu for create/rename/delete/archive and "add sub-project". Each project has a color and
icon picker. Clicking a project opens it in the main area showing its sections (empty
task lists for now). Optimistic updates via TanStack Query.
```
**Claude reviews:** nesting depth enforcement, reorder logic, optimistic update correctness.

---

### Phase 4 — Task CRUD + list view + Inbox

**Goal:** Create, edit, complete, and view tasks.

**Cursor prompt:**
```
Implement the core task object per spec §5. In /lib/tasks add create/update/complete/
delete/reorder functions; expose them via /app/api. Build:
- A task ROW component (checkbox to complete, title, due/deadline chips, priority flag,
  label pills) with inline edit.
- A task DETAIL panel (side sheet) for full editing: title, markdown notes, due date,
  deadline, priority, labels, estimated minutes, energy, and subtasks (add/complete/reorder
  child tasks).
- A LIST view that renders a project's tasks grouped by section, with drag-to-reorder and
  drag-between-sections.
- The INBOX view: tasks with project_id = null in the active workspace.
Completing a task sets is_completed + completed_at and hides it (with an "show completed"
toggle). All mutations are optimistic.
```
**Claude reviews:** subtask handling, completed-task behavior, that everything routes through /lib/tasks.

---

### Phase 5 — Natural-language quick add (HERO FEATURE)

**Goal:** Type one line, get a fully structured task.

**Cursor prompt:**
```
Build the natural-language quick-add bar (global, opens with a keyboard shortcut like
Cmd/Ctrl+K). The user types something like:
  "Email the landlord every 2nd Tuesday at 9am #home p1 ~30m for the lease"
Parsing pipeline in /lib/ai/parse-task.ts:
1. First run chrono-node locally to extract obvious dates/times (fast, free).
2. Then call Claude Haiku (model claude-haiku-4-5-20251001) with a tool/structured-output
   schema (Zod) to return: title, due_date, due_has_time, deadline, priority (map p1–p4),
   project (match by #name in the active workspace, else inbox), labels (match/create),
   recurrence_rule (RRULE), estimated_minutes, energy. Use a stable system prompt so prompt
   caching applies. Keep latency low and cost minimal.
3. Show a preview of the parsed fields the user can tweak before saving; saving calls the
   /lib/tasks create function.
Handle ambiguity gracefully (no crash on unparseable input — fall back to title-only).
```
**Claude reviews:** the parsing schema, the Haiku prompt, caching setup, the local-first fallback, edge cases.

---

### Phase 6 — Scheduling: dates, recurrence, reminders + Today/Upcoming

**Goal:** Make the calendar-aware views real.

**Cursor prompt:**
```
Add proper scheduling. Date/deadline pickers in the task detail (separate due_date and
deadline, with an optional time toggle driving due_has_time). Recurrence: a picker that
writes an RRULE string and, on completing a recurring task, generates the next occurrence
via the rrule library. Reminders: let users add one or more time-based reminders (absolute
remind_at or relative offset before due) stored in the reminders table; stub the delivery
mechanism behind a /lib/reminders interface (real push comes in v1.1).
Build the TODAY view (tasks due today + overdue, across the active workspace) and the
UPCOMING view (grouped by day for the next 7 days). Both support inline complete and
drag-to-reschedule.
```
**Claude reviews:** recurrence next-occurrence logic, overdue handling, timezone correctness.

---

### Phase 7 — Labels, priorities, filters & search

**Goal:** Find and slice tasks.

**Cursor prompt:**
```
Implement workspace-scoped labels (CRUD, color) and a labels view. Add priority filtering
and sorting everywhere tasks are listed. Build SAVED FILTERS: a query builder (combine
project, label, priority, due/deadline ranges, energy) stored as jsonb in saved_filters,
each rendering as its own smart view in the sidebar. Add a fast text search across task
titles/notes in the active workspace. Keep all querying server-side through /lib/tasks
with Zod-validated query objects.
```
**Claude reviews:** the filter query schema (it'll be reused by the AI later), search performance.

---

### Phase 8 — Board + Calendar views (fast-follow)

**Goal:** Two more ways to see the same data.

**Cursor prompt:**
```
Add a BOARD (Kanban) view for projects: columns = sections, cards = tasks, drag cards
between columns to change section and reorder (update position). Add a CALENDAR view
(month + week) rendering tasks on their due_date with drag-to-reschedule and a quick-add
on a day. Let each project remember its default_view. Reuse the existing task row/detail
components — no new data logic.
```
**Claude reviews:** that views share components and hit no new business logic; drag interactions.

---

### Phase 9 — In-app conversational AI assistant (DIFFERENTIATOR)

**Goal:** Chat with your tasks.

**Cursor prompt:**
```
Build an AI assistant panel. Define a set of TOOLS that wrap /lib/tasks functions:
create_task, update_task, complete_task, list_tasks (with the filter schema from Phase 7),
move_task, create_project, etc. — each Zod-typed. Implement a /app/api/assistant route that
calls Claude Sonnet (claude-sonnet-4-6) with these tools using the Anthropic SDK's tool-use
loop: the model can call tools, you execute them against /lib/tasks (scoped to the active
workspace + user), feed results back, and stream the final reply to a chat UI. Support
multi-turn (send conversation history each call). Examples it must handle: "move everything
due today that I didn't finish to tomorrow", "what's overdue in my Work workspace?",
"add three subtasks to the lease task". Enforce that the assistant can only act within the
authenticated user's workspaces.
```
**Claude reviews:** tool schemas, the tool-use loop, auth/scoping enforcement, streaming, guardrails on destructive actions (confirm before bulk delete).

---

### Phase 10 — MCP server + personalization basics (DIFFERENTIATOR)

**Goal:** Let *external* agents (Claude, etc.) drive your tasks — and add first personalization.

**Cursor prompt:**
```
Create a standalone MCP server in /mcp-server using @modelcontextprotocol/sdk that exposes
the SAME task tools from Phase 9 (create_task, update_task, complete_task, list_tasks,
move_task, create_project, list_workspaces, etc.) by importing /lib/tasks. Authenticate
the connecting agent to a specific user (token-based) and scope every call to that user's
workspaces. Provide a README showing how to connect it as a connector in an AI client.
Separately, add personalization: a theme switcher (light/dark + a few accent themes via
shadcn/Tailwind tokens) and per-project color/icon already exist — extend with a simple
user settings page.
```
**Claude reviews:** that the MCP server reuses /lib/tasks (zero logic duplication), the auth/scoping model, and the tool descriptions (these are what external agents read — they must be clear).

---

## 8. Milestones

- **M1 (Phases 0–4):** You can sign in, organize workspaces/projects/sections, and manage tasks.
- **M2 (Phases 5–7):** Natural-language capture + scheduling + filters — now it's genuinely usable daily.
- **M3 (Phase 8):** Board + calendar views.
- **M4 (Phases 9–10):** AI assistant + MCP server — the AI-native vision is live.

After M4, revisit the feature brief's productivity layer (Pomodoro, habits, stats) and the "what should I do now?" engine for v1.1.

---

## 9. Review rhythm (Claude's role)

Bring me: the diff/files after each phase, anything Cursor flagged as uncertain, and any schema or API change. I'll check architecture integrity (especially the "everything routes through /lib/tasks" rule), the AI prompts and tool schemas, security/workspace scoping (app-layer in /lib/tasks), and edge cases — then green-light the next phase.