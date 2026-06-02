# Cloop — Design System & UI/UX Foundation (Cursor Prompt)

*Establish this now, before Phase 3. It defines Cloop's aesthetic, design tokens, motion language, component primitives, and interaction standards, and refactors the existing Phase 0–2 surfaces onto them — so every later phase inherits a consistent, premium UI instead of accumulating inconsistency. The pasteable Cursor prompt is in §8; everything above it is the spec the prompt implements (and your living reference).*

---

## 1. Design philosophy (the bar)

Cloop should feel like it belongs next to **Linear, Things 3, Superhuman, and Raycast** — not as a clone, but in *calibre*. The throughline of those apps is not heavy animation; it's **intention**. They are fast, calm, content-first, keyboard-first, and every pixel and every transition has a job.

Two rules govern everything:

1. **Intentional, not maximal.** Motion exists to (a) confirm an action, (b) preserve spatial continuity when something moves or appears, or (c) guide attention. If an animation does none of those, it doesn't ship. A to-do app is opened dozens of times a day — it must feel instant and quiet, never busy.
2. **One cohesive system, applied everywhere.** Premium feel comes from consistency: the same tokens, the same timing curves, the same primitives across the whole app. Never raw hex values, never one-off `transition` declarations, never an ad-hoc component when a primitive exists.

**Aesthetic direction — "quiet precision":** warm-neutral foundation, generous-but-disciplined whitespace, hairline structure, characterful typography, a single sharp signature accent, and tactile physics-based motion. Refined minimalism executed meticulously. Light and dark are both first-class from day one.

**The one unforgettable thing — "close the loop":** completing a task is the signature moment. The checkbox is a ring; on complete, the ring's stroke *closes* (animates to a full circle) with a spring pop and a soft check, the title de-emphasizes, and the row gently settles out of the list. It's quick, satisfying, and ties the core interaction to the product's name. This is the detail people will describe to others.

---

## 2. Foundations — color

Use **OKLCH** (perceptually uniform, modern) and define everything as **semantic CSS variables** layered on top of the existing shadcn token setup — extend it, don't replace it. Every color in the app references a token; changing the accent token re-skins the entire product (this is also the backbone of the Phase-10 personalization).

**Neutrals** — a warm-tinted scale (a faint warmth keeps it from feeling clinical), from `paper` (app background) through `surface` / `surface-elevated` (cards, sheets, popovers) to `ink` (primary text). Hairline `border` and `border-strong` tokens carry structure.

**Signature accent** — one confident, *non-cliché* accent (a refined teal-jade is the recommended default — deliberately not the generic SaaS blue/purple). It appears only as sharp, intentional moments: primary actions, current selection, focus rings, active nav. Neutrals dominate; the accent punctuates. Provide an accent scale (subtle bg tint → solid → hover/active).

> Hard "no": no purple-gradient-on-white, no evenly-distributed rainbow UI. Dominant neutrals + one sharp accent.

**Semantic + status** — `success`, `warning`, `danger`, `info`, each with a solid and a soft-tint variant. **Priority palette** (distinct from the accent): P1 = red, P2 = amber, P3 = blue, P4 = neutral. **Energy** (low/medium/high) gets its own restrained 3-step scale.

**Dark mode** — not an inversion. Convey elevation with progressively lighter surfaces + subtle borders rather than large shadows; raise accent luminance slightly so it stays vivid on dark. Verify both themes hit WCAG AA contrast.

---

## 3. Foundations — typography

**Avoid Inter / Roboto / system fonts.** Load via `next/font` (self-hosted, no layout shift).

- **Body / UI: "Hanken Grotesk"** — a humanist grotesque that's highly legible at small sizes with quiet character. Enable **tabular figures** for dates, times, counts, and durations so numbers don't jitter.
- **Display / brand: "Bricolage Grotesque"** — distinctive and editorial, used for the Cloop wordmark, large headings, empty-state headlines, and onboarding. Adds personality without touching the dense working UI.
- **Mono: "Geist Mono"** (or JetBrains Mono) — for the keyboard-shortcut `Kbd` component and any timestamps/IDs.

*(Fonts are swappable, but keep the body/display/mono split — one characterful body, one expressive display, one mono.)*

**Type scale** (rem, 1.0 base ≈ 16px): `display` 2.5 / `h1` 1.875 / `h2` 1.375 / `h3` 1.125 / `body` 0.9375 (15px, the workhorse) / `small` 0.8125 / `caption` 0.75. Line-heights tight on display (1.05–1.15), comfortable on body (1.5). Slight negative tracking on large display sizes.

---

## 4. Foundations — spacing, radii, elevation, icons

- **Spacing:** strict 4px grid — `1`=4, `2`=8, `3`=12, `4`=16, `6`=24, `8`=32, `12`=48. Everything snaps to it.
- **Radii:** cohesive scale — `sm` 6, `md` 8, `lg` 10, `xl` 14, plus `full` for chips/pills/avatars. Slightly rounded, never bubbly.
- **Elevation/shadow:** soft, low-opacity, multi-layer shadows reserved for floating surfaces (command palette, popovers, dropdowns, sheets, dragged cards). Working surfaces use **hairline borders, not shadows** — that's the crisp "Linear" look. Define `shadow-popover`, `shadow-sheet`, `shadow-drag`.
- **Icons:** `lucide-react`, consistent **1.5px stroke**, sized 16/18/20 to match text. One icon family throughout.
- **Atmosphere (used sparingly):** a whisper-subtle grain/noise texture and a soft radial depth are allowed *only* on "marketing-ish" surfaces — auth, onboarding, empty states — and stay **off** dense working surfaces (task lists, board, calendar), which remain clean and fast.

---

## 5. Motion system

**Library:** **Motion** (`motion`, imports from `motion/react`). This is the current name for Framer Motion. Use it for presence (enter/exit), layout animations, gestures, and springs. For cross-*view* and route transitions, use the **View Transitions API** (native, modern) for the morph, with Motion handling component-level choreography.

**Centralize all timing in one file** (`/lib/motion.ts`) — no component invents its own durations or easings:

```ts
export const duration = { instant: 0.08, fast: 0.14, base: 0.2, slow: 0.32, slower: 0.48 };
export const ease = {
  standard:   [0.2, 0, 0, 1],   // enters / most transitions (ease-out feel)
  emphasized: [0.3, 0, 0, 1],   // larger, expressive surface moves
  exit:       [0.4, 0, 1, 1],   // exits (ease-in)
};
export const spring = {
  snappy: { type: "spring", stiffness: 520, damping: 36, mass: 0.8 }, // UI, hovers, taps
  smooth: { type: "spring", stiffness: 320, damping: 34 },            // sheets, panels
  gentle: { type: "spring", stiffness: 180, damping: 26 },            // ambient
  pop:    { type: "spring", stiffness: 600, damping: 22 },            // the loop-close
};
export const stagger = { fast: 0.03, base: 0.04 }; // list reveals
```
Define reusable variants here too (`fadeInUp`, `popIn`, `listItem`, `sheetFromRight`, `staggerContainer`) so surfaces compose them rather than re-declaring.

**Non-negotiable performance rules:**
- Animate **only `transform` and `opacity`** (compositor-thread, 60fps). Never animate width/height/top/left/margin — use `transform`/`scale` or Motion `layout`.
- Wrap conditionally-rendered elements in `AnimatePresence`; use Motion `layout` / `layoutId` for reorder and "magic-move" effects.
- Virtualize long task lists; keep animations cheap on large collections.
- Wrap the app in `MotionConfig` and fully **respect `prefers-reduced-motion`**: reduce to opacity-only/instant, never remove feedback. (Accessibility *and* premium feel.)

**Motion catalogue (mapped to Cloop surfaces):**

| Surface / action | Motion |
|---|---|
| **Task complete (signature)** | Ring stroke closes → `spring.pop` scale pop + soft check → title de-emphasizes → row settles out via `AnimatePresence`. Subtle haptic on mobile. |
| **Task list reorder / drag-drop** | Motion `layout` so siblings reflow smoothly; dragged row lifts (`shadow-drag`, slight scale), follows with `spring.snappy`, settles on drop. |
| **Add task** | Quick-add bar springs open; new row enters with `listItem` (slide+fade). |
| **Task detail sheet** | Slides in from right (`sheetFromRight`, `spring.smooth`), backdrop fades; inner fields can light-stagger. Bottom sheet on mobile. |
| **Command palette (⌘K)** | Backdrop blur+fade, panel `popIn`, results `staggerContainer`. A hero interaction — make it feel weightless. |
| **Sidebar / workspace + project nav** | Active-item highlight animates position via `layoutId` (the magic-move pill); folders/sub-projects expand/collapse with `layout`. |
| **View switch (list ↔ board ↔ calendar)** | View Transitions API for the cross-view morph; component-level handled by Motion. |
| **Toasts** | `sonner`, slide+fade, graceful stacking. |
| **Hover / press** | Background tint on hover; `scale: 0.98` on press, `spring.snappy`. Subtle, everywhere, consistent. |
| **Loading** | Optimistic UI first (spinners are the exception). Where needed: subtle skeleton shimmer, not spinners. |
| **Empty states / onboarding** | One well-orchestrated staggered reveal + display font + the allowed subtle atmosphere. High-impact, used once. |

---

## 6. Chips & the component primitive kit

You asked specifically about chips — they're a first-class, unified primitive in Cloop.

**`Chip` / `Badge`** — one component, used for labels, priority, due/deadline, energy, project tags, and filters.
- Variants: **soft** (tinted bg `color/12` + `color` text — the modern default), **solid**, **outline**.
- Sizes: `sm` / `md`. Optional leading icon, optional dot, optional **removable** (× with animated exit).
- **Interactive (filter) chips** toggle selected/unselected with a spring and an accent ring.
- **Priority chips** use the priority palette; **date chips** show relative text ("Today", "Tomorrow", "Fri") and turn `danger` when overdue; **energy chips** use the energy scale.
- Add/remove animates (`popIn` / scale-out) — never a hard cut.

**The primitive kit** (build/standardize on top of shadcn + Radix; each is themed via tokens, motion-aware, and accessible). All future phases must use these — no bespoke equivalents:

`Button` (variants: primary/secondary/ghost/destructive; sizes; loading state) · `IconButton` · `Input` / `Textarea` (with focus ring) · `Select` / `Combobox` · **`Checkbox`** (the custom loop-closing one) · `Chip`/`Badge` · `Tooltip` · `Popover` · `DropdownMenu` / `ContextMenu` · `Dialog` / **`Sheet`** (animated; slots: Header / Body / Footer — see §10.1) · **`QuickAddDialog`** (⌘K, NL parsing — see §10.6) · **`CommandMenu`** (⌘⇧K, via `cmdk`) · `Toast` (via `sonner`) · `Avatar` · `Tabs` · `SegmentedControl` (for view switching) · `Switch` · **`Kbd`** (shortcut display, mono) · `Skeleton` · `EmptyState` · `ScrollArea` · `Separator`.

---

## 7. Interaction & UX standards

- **Keyboard-first.** A global **quick add (⌘/Ctrl-K)** and **command palette (⌘/Ctrl-⇧-K)** are the spine. Shortcuts for the frequent actions (complete, edit, jump-to-project, switch view), arrow-key navigation in lists, real focus management, and a `?` shortcuts cheat-sheet. Show `Kbd` hints in menus and tooltips.
- **Instant & optimistic.** Every mutation reflects immediately (TanStack Query optimistic updates); motion supplies the feedback; failures roll back and surface a `sonner` toast. The app should never feel like it's "waiting."
- **Accessibility (AA, non-negotiable).** Visible accent focus rings on every interactive element, full keyboard operability, correct ARIA roles for menus/dialogs/drag, semantic HTML, screen-reader labels, AA contrast in both themes, `prefers-reduced-motion` honored, and ≥44px touch targets on mobile.
- **Responsive.** Desktop-first (it's a productivity tool) but graceful to tablet/mobile: sidebar collapses to a drawer, sheets become bottom sheets, drag stays touch-friendly.
- **Density.** Comfortable default with a **Compact mode** toggle (Linear-style) — sets up personalization without extra rework later.

---

## 8. ▶ THE CURSOR PROMPT (paste this)

```
Establish Cloop's complete design system and refactor the existing Phase 0–2 surfaces
onto it. This is foundational — do it thoroughly so every later phase inherits it.
Follow the spec in cloop-design-system-and-cursor-prompt.md (§1–§7) exactly.

GUIDING PRINCIPLES (enforce throughout):
- Motion is intentional, never decorative: it only confirms an action, preserves spatial
  continuity, or guides attention. This is a fast, calm, keyboard-first productivity app.
- One cohesive system applied everywhere. NEVER use raw hex values, one-off transition/
  duration declarations, or a bespoke component when a primitive exists.
- Aesthetic: "quiet precision" — warm-neutral foundation, one sharp signature accent,
  characterful typography (NOT Inter/system fonts), light + dark first-class. No purple
  gradients, no rainbow UI.

1) DEPENDENCIES
Install and configure: motion (import from "motion/react" — this is the current Framer
Motion package), sonner (toasts), cmdk (command palette; via shadcn's Command if present),
next-themes (light/dark), lucide-react (icons). Use next/font to self-host Hanken Grotesk
(body, with tabular figures), Bricolage Grotesque (display), and Geist Mono (mono).

2) TOKEN FOUNDATION
Extend the existing shadcn token layer in globals.css (do not replace it). Define semantic
CSS variables in OKLCH for: warm-neutral scale (paper, surface, surface-elevated, ink,
border, border-strong), the signature accent + its scale (recommended default: a refined
teal-jade), success/warning/danger/info (solid + soft), the priority palette (P1 red /
P2 amber / P3 blue / P4 neutral), and a 3-step energy scale. Provide full light AND dark
values (dark = lighter surfaces + borders for elevation, not inversion). Wire the spacing
(4px grid), radii (sm6/md8/lg10/xl14/full), and shadow tokens (popover/sheet/drag) into the
Tailwind theme. Verify AA contrast in both themes.

3) MOTION FOUNDATION
Create /lib/motion.ts with the duration, ease, spring, and stagger tokens and reusable
variants (fadeInUp, popIn, listItem, sheetFromRight, staggerContainer) from §5. Add a
MotionConfig at the app root and fully respect prefers-reduced-motion (reduce to opacity/
instant, never remove feedback). Rule: animate ONLY transform and opacity; use Motion
`layout`/`layoutId` for reorder and magic-move; wrap exits in AnimatePresence.

4) PRIMITIVE KIT
Build the full primitive library from §6 in /components/ui on top of shadcn/Radix, each
themed via tokens, motion-aware, and accessible (focus rings, ARIA, keyboard): Button,
IconButton, Input, Textarea, Select, Combobox, Checkbox (the custom loop-closing one),
Chip/Badge (soft/solid/outline, sizes, icon, removable, interactive filter variant,
priority/date/energy presets), Tooltip, Popover, DropdownMenu, ContextMenu, Dialog, Sheet,
CommandMenu, Toast (sonner), Avatar, Tabs, SegmentedControl, Switch, Kbd, Skeleton,
EmptyState, ScrollArea, Separator.

   SIGNATURE: the Checkbox is Cloop's signature interaction. On complete, a ring stroke
   closes into a full circle with the `pop` spring + a soft check, the task title
   de-emphasizes, and (in lists) the row settles out via AnimatePresence. Add a subtle
   mobile haptic. Make it feel great.

5) LIVING STYLE GUIDE
Create a dev-only /design route that showcases every color token, the type scale, all
spacing/radii, the motion presets (with live demos incl. the loop-close), and every
primitive with all variants/states. This is the reference and a self-check for consistency.

6) REFACTOR PHASE 0–2 SURFACES
Move all existing UI onto the new system: auth screens (with the allowed subtle
atmosphere), the app shell, the sidebar, and the workspace switcher — using the primitives,
tokens, and motion. Animate the sidebar's active-item highlight with layoutId (magic-move
pill). Add the next-themes provider with a light/dark toggle (minimal UI is fine now; full
theming lands in Phase 10), the global Toaster (sonner), and a working ⌘/Ctrl-K command
palette skeleton wired into the app shell.

7) DESIGN RULES FOR FUTURE PHASES
Add .cursor/rules/design.mdc codifying: use tokens not hex; use /lib/motion presets not
ad-hoc timings; animate only transform/opacity; respect prefers-reduced-motion; use the
/components/ui primitives (never bespoke equivalents); keyboard-first + AA accessibility;
light + dark parity. Every future phase must conform.

ACCEPTANCE CRITERIA: interactions run at 60fps; prefers-reduced-motion fully respected;
light and dark both pass AA; everything is keyboard-operable with the command palette live;
no raw hex or one-off transitions anywhere; all refactored surfaces use the primitives; the
/design route renders the complete system including the loop-close demo.
```

---

## 9. What this sets up

After this, every remaining phase is a *composition* job, not a styling job: Phase 3's project/section tree, Phase 4's task rows and detail sheet, Phase 5's quick-add, the Phase 8 board/calendar, and the Phase 9 AI panel all just assemble existing primitives with the existing motion presets — so they look and feel consistent for free, and Phase 10's theming is mostly already done via the token layer. Build the `/design` route first in the refactor and keep it open as your visual regression check.

---

## 10. Phase implementation patterns

Living reference for surfaces built on top of the foundation. **Every new phase adds or extends a subsection here** — do not invent one-off layout, spacing, or component patterns when a documented one exists.

### 10.1 Sheet primitive (`/components/ui/sheet.tsx`)

Floating panel for contextual detail. Used for task detail, mobile sidebar, and future panels.

**Visual**
- Background: `bg-surface-elevated` (not raw `popover`)
- Text: `text-ink` / `text-ink-muted` for descriptions
- Border: hairline `border-border` on the edge facing the app (left for right sheet, top for bottom sheet)
- Shadow: `shadow-sheet` token only — never `shadow-lg` or ad-hoc shadows
- Backdrop: `bg-ink/20` + `backdrop-blur-xs`

**Layout slots** (compose in this order; never skip the structure):
| Slot | Purpose | Classes |
|---|---|---|
| `SheetHeader` | Sticky top — title, primary control | `px-6 py-4`, `border-b border-border`, shrink-0 |
| `SheetBody` | Scrollable content | `px-6 py-4`, `flex-1 overflow-y-auto`, `min-h-0` |
| `SheetFooter` | Sticky bottom — destructive / secondary actions | `px-6 py-4`, `border-t border-border`, shrink-0 |

**Sizing**
- Desktop (right): `w-[min(100%,24rem)]`, full viewport height
- Mobile (bottom): `max-h-[90dvh]`, `rounded-t-xl`, slides up — use `useIsMobile()` to switch `side`
- Content wrapper: `flex h-full flex-col gap-0 p-0` on `SheetContent` so slots control padding

**Motion**
- Enter/exit: `sheetFromRight` preset (desktop) / translate-y (bottom) — built into the primitive via CSS transitions aligned to `duration.base`
- Inner content: optional `fadeInUp` stagger on fields after open (`/lib/motion.ts`)

**Close control**
- Ghost `IconButton` at `top-4 right-4`; header content gets `pr-10` to avoid overlap

### 10.2 Task detail sheet (Phase 4)

Opened from any `TaskRow` click (inbox, project sections). State: `useTaskDetailStore`.

**Header**
- `LoopCheckbox` + inline title input (`font-display text-h2`)
- Title saves on blur; completed tasks show `line-through` + muted ink
- Accessible title via `SheetTitle` (sr-only) + `aria-label` on input

**Body sections** — grouped with `Separator`, labeled with `DetailField`:
1. **Notes** — `Textarea`, `bg-surface`, min-height 6rem, save on blur
2. **Schedule** — due (`datetime-local`) + deadline (`date`) in 2-col grid; stacks on mobile
3. **Attributes** — priority + energy `Select`s (display `PriorityChip` / `EnergyChip` in trigger), estimated minutes
4. **Labels** — interactive `Chip` toggles (selected = full opacity + accent ring); hidden when workspace has no labels
5. **Subtasks** — nested list inside `rounded-lg border border-border bg-paper` container; `TaskRow` with `openDetailOnClick={false}`; delete via hover trash `IconButton` (`onDelete`)

**Field label style** (`DetailField`)
- `text-caption font-medium uppercase tracking-wide text-ink-muted`
- 4px-grid spacing: `space-y-2` between label and control
- Inputs inside sheets use `bg-surface` to differentiate from elevated panel background

**Footer**
- Single destructive action: ghost button, `text-danger`, `hover:bg-danger-soft` — not a full-width red bar

**Loading**
- `TaskDetailSkeleton` using `Skeleton` primitive in header + body slots — never bare "Loading…" text

**Do not**
- Put `overflow-y-auto` on `SheetContent` (use `SheetBody`)
- Use raw `<Label>` from shadcn without the caption uppercase treatment
- Use bespoke label toggle buttons — use `Chip` with `selected` + `onClick`
- Nest a second sheet for subtasks

**Labels (Phase 4 bridge until Phase 7)**
- Toggle existing labels via `Chip` in the detail sheet
- Create labels inline in the sheet (name + color) — uses authenticated `/api/labels`
- External API clients (Postman, etc.) must send the **session cookie** from a logged-in browser; the JSON body alone is not enough (`requireUser()`)

**Command palette quick add (Phase 4 bridge — replaced by Phase 5)**
- ~~`⌘K` opens the command palette with plain inbox add~~
- Phase 5: `⌘K` opens **Quick add** (NL parsing); command palette moves to `⌘⇧K`

### 10.6 Natural-language quick add (Phase 5)

Global dialog on **⌘/Ctrl+K** — the hero quick-add surface.

**Flow**
1. User types one line of natural language (e.g. `Email landlord every 2nd Tuesday at 9am #home p1 ~30m`)
2. **Parse** (button or ↵) → `POST /api/ai/parse-task` → chrono-node locally, then Claude Haiku structured output
3. Editable **preview** card: title, due, deadline, priority, energy, duration, project, labels, recurrence
4. **Create task** (↵ when preview visible) → `/api/tasks` with label match/create

**Visual**
- `Dialog` centered upper-third (`top-[20%]`), `max-w-xl`, `p-0` slot layout
- Header: `SparklesIcon` + "Quick add", caption description
- Input row: full-width `Input` (`bg-surface`, `h-10`) + secondary **Parse** button
- Preview: `rounded-lg border border-border bg-paper p-4` — same field label style as task detail (`text-caption uppercase text-ink-muted`)
- Footer: `↵` hint + Cancel / Create task

**Shortcuts**
| Action | Shortcut |
|---|---|
| Quick add | `⌘K` |
| Command palette (navigate) | `⌘⇧K` |

**Parsing**
- Pipeline in `/lib/ai/parse-task.ts`: chrono-node → Haiku (`claude-haiku-4-5-20251001`) with `zodOutputFormat`
- Stable system prompt with `cache_control: ephemeral` for prompt caching
- Missing `ANTHROPIC_API_KEY` → local fallback (chrono + regex for p1–p4, duration, #tags); never crashes
- Unparseable AI response → title-only fallback with reason banner

**Do not**
- Put NL parsing in the command palette (keep navigation separate)
- Auto-create without preview step
- Skip workspace scoping on parse API

### 10.3 Task row (Phase 4)

**Layout:** `[drag handle] [LoopCheckbox] [title + chips] [chevron]` in a single clickable row.

**Interaction**
- Row click → `openTask(id)` via Zustand store
- Checkbox and drag handle: `stopPropagation` so they don't open the sheet
- Double-click title → inline edit
- Chevron: `opacity-0 group-hover:opacity-100` affordance for detail

**Drag handle:** `opacity-40` at rest, full on hover; listeners only on handle, not whole row.

**Chips row:** priority, due, deadline, duration, labels — only rendered when set (P4 / empty dates hidden).

### 10.4 Project sidebar drag (Phase 3/4)

**Single `DndContext`** at `ProjectTree` root — never nest per-level contexts inside sortable rows.

- Drag handle is **outside** the project `Link` (prevents accidental navigation on drop)
- `setActivatorNodeRef` on grip only; row link uses `prefetch={false}`
- `DragOverlay` for the dragged project pill
- Reorder persists via optimistic cache update — no refetch-on-settled (avoids flicker)
- Sub-projects reorder within their parent only (same `parentProjectId` group)

### 10.5 Project sections + task drag (Phase 4)

**Single `DndContext`** for sections and tasks — never nest task + section contexts.

- Section sortable: `data: { type: 'section' }`, listeners on header grip only
- Task sortable: `data: { type: 'task', sectionId }`, listeners on row grip only
- Cross-section move: `onDragOver` updates container state; persist on `onDragEnd`
- Section drop target: `useDroppable({ id: 'section-${id}' })` on task list area

### 10.7 Today / Upcoming + scheduling (Phase 6)

**Today view** (`/today`) — Overdue + Today buckets from `GET /api/tasks/today`. **Upcoming** (`/upcoming`) — 7 day groups from `GET /api/tasks/upcoming`. Client sends `asOf` + `tzOffset` for local calendar boundaries.

**Drag-to-reschedule:** `ScheduledDayGroups` — single `DndContext`, droppable `day-${dateKey}` buckets, cross-bucket drop → `POST /api/tasks/reschedule`.

**Task detail Schedule section:** due date with **Include due time** toggle (`dueHasTime`), deadline, `RecurrenceField` (RRULE presets), `RemindersField` (relative or absolute → `/api/reminders`).

**Recurring complete:** completing a task with `recurrenceRule` spawns the next occurrence via `rrule` in `completeTask()`.

**Reminders delivery:** stub only in `/lib/reminders/delivery.ts` until v1.1 push.

### 10.8 Labels, filters & search (Phase 7)

**Labels** (`/labels`) — workspace label list with open-task counts; `/labels/[id]` shows filtered tasks.

**Smart views** — saved filters in `saved_filters.query` (jsonb); sidebar under **Smart views**; `/filters/[id]` renders via `FilteredTasksView`.

**Search** — `GET /api/tasks/search` and `/search?q=`; command palette (⌘⇧K) includes **Search tasks for "…"**.

**List controls** — `TaskListControls` on Inbox, projects, label/filter/search views: priority chip toggles + sort by due/priority/created/manual.

**Server querying** — `queryTasks()` in `/lib/tasks/query.ts` with Zod-validated filters (labels, priorities, energy, date ranges, search, sort).

### 10.9 Board + Calendar views (Phase 8)

**View switcher** — `SegmentedControl` on project page header (`List | Board | Calendar`); persists to `projects.default_view`.

**Board** — `ProjectBoardView`: horizontal Kanban columns = sections (+ unsectioned); same DnD/reorder pattern as list view (`reorderTasks` with `sectionId`).

**Calendar** — `ProjectCalendarView`: week mode uses `ScheduledDayGroups` with drag-to-reschedule; month mode shows task chips per day with + quick-add. Tasks filtered from `useProjectTasks()` by `dueDate`.

**Layout** — board/calendar use `max-w-7xl`; list stays `max-w-3xl`.

### 10.10 AI assistant (Phase 9)

**Panel** — right-side sheet (`AssistantPanel`); open via header button, ⌘⇧K → “Open assistant”, or **⌘⇧A**. Assistant replies render as GFM markdown (lists, emphasis, code, tables); user messages stay plain text.

**Backend** — `POST /api/assistant` streams SSE events (`text`, `tool`, `error`, `done`). Claude Sonnet runs a tool-use loop against `/lib/tasks` (scoped to active workspace + user).

**Tools** — `list_tasks`, `create_task`, `update_task`, `complete_task`, `delete_task` (requires `confirmed`), `move_task`, `reschedule_task`, `bulk_reschedule`, `list_projects`, `create_project`, `list_labels`, `search_tasks`, `list_today_overdue`, `list_workspaces`.

**Guardrails** — delete requires explicit user confirmation in chat; max 8 tool turns per request.

### 10.11 MCP server + personalization (Phase 10)

**MCP** — standalone stdio server at `mcp-server/` (`pnpm mcp`). Token auth via Settings → MCP; tools reuse `/lib/ai/tools/execute` + `switch_workspace`. See `mcp-server/README.md`.

**Personalization** — `/settings` page: appearance (system/light/dark), accent themes (jade, cobalt, rose, amber) via `data-accent` on `<html>`, stored in `profiles.settings` jsonb.

---

## 11. What this sets up (continued)

Phase 5+ surfaces (quick-add, Today/Upcoming, board, calendar, AI panel) compose these same primitives. Before building a new surface, check §10 for an existing pattern; if none fits, implement it once and document it here.