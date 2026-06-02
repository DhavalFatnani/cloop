/**
 * Seed dummy inbox tasks for local dev (virtualization, filters, etc.).
 *
 * Usage:
 *   pnpm db:seed-tasks          # 50 tasks, default workspace
 *   pnpm db:seed-tasks 60       # custom count
 *   WORKSPACE_ID=... pnpm db:seed-tasks
 */
import { config } from "dotenv";
import { asc, eq } from "drizzle-orm";

config({ path: ".env.local" });
config();

import { db, workspaces } from "../lib/db";
import { createTask } from "../lib/tasks/tasks";

const TITLE_STEMS = [
  "Review quarterly goals",
  "Call dentist for appointment",
  "Draft project brief",
  "Pay utility bill",
  "Schedule team sync",
  "Research competitor pricing",
  "Update portfolio site",
  "Book flight for conference",
  "Write weekly status update",
  "Organize desk drawer",
  "Reply to landlord email",
  "Plan meal prep for the week",
  "Fix flaky CI test",
  "Read chapter on product strategy",
  "Renew domain registration",
  "Prepare slides for standup",
  "Buy birthday gift",
  "Cancel unused subscription",
  "Walk through onboarding flow",
  "Archive old project files",
  "Review pull request feedback",
  "Water plants",
  "Submit expense report",
  "Outline blog post draft",
  "Clean up inbox labels",
];

function dueDateForIndex(index: number): string | null {
  const bucket = index % 10;
  const base = new Date();
  base.setHours(12, 0, 0, 0);

  if (bucket === 0) return null;
  if (bucket === 1) {
    base.setDate(base.getDate() - (1 + (index % 5)));
    return base.toISOString();
  }
  if (bucket === 2) return base.toISOString();
  if (bucket === 3) {
    base.setDate(base.getDate() + 1);
    return base.toISOString();
  }
  if (bucket === 4) {
    base.setDate(base.getDate() + 2 + (index % 4));
    return base.toISOString();
  }
  base.setDate(base.getDate() + 7 + (index % 14));
  return base.toISOString();
}

async function resolveWorkspace() {
  const explicitId = process.env.WORKSPACE_ID?.trim();
  if (explicitId) {
    const [row] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, explicitId))
      .limit(1);
    if (!row) {
      throw new Error(`Workspace not found: ${explicitId}`);
    }
    return row;
  }

  const [defaultWorkspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.isDefault, true))
    .orderBy(asc(workspaces.createdAt))
    .limit(1);

  if (defaultWorkspace) return defaultWorkspace;

  const [anyWorkspace] = await db
    .select()
    .from(workspaces)
    .orderBy(asc(workspaces.createdAt))
    .limit(1);

  if (!anyWorkspace) {
    throw new Error(
      "No workspace found. Sign in to the app once to create your profile and default workspace.",
    );
  }

  return anyWorkspace;
}

async function main() {
  const count = Math.max(
    1,
    Number.parseInt(process.argv[2] ?? "50", 10) || 50,
  );

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set (.env.local)");
  }

  const workspace = await resolveWorkspace();
  const userId = workspace.ownerId;

  console.log(
    `Seeding ${count} inbox tasks into "${workspace.name}" (${workspace.id})…`,
  );

  for (let i = 0; i < count; i += 1) {
    const stem = TITLE_STEMS[i % TITLE_STEMS.length];
    const batch = Math.floor(i / TITLE_STEMS.length) + 1;
    const title =
      batch > 1 ? `${stem} (#${batch})` : stem;

    await createTask(userId, {
      workspaceId: workspace.id,
      projectId: null,
      title,
      priority: (i % 4) + 1,
      dueDate: dueDateForIndex(i),
      dueHasTime: i % 7 === 0,
      estimatedMinutes: i % 3 === 0 ? 15 + (i % 4) * 15 : null,
      energy: (["low", "medium", "high"] as const)[i % 3],
    });

    if ((i + 1) % 10 === 0) {
      process.stdout.write(`  ${i + 1}/${count}\n`);
    }
  }

  console.log(`Done. Created ${count} tasks in inbox.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
