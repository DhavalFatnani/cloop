import {
  boolean,
  date,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const projectDefaultView = pgEnum("project_default_view", [
  "list",
  "board",
  "calendar",
]);

export const taskEnergy = pgEnum("task_energy", ["low", "medium", "high"]);

export const attachmentKind = pgEnum("attachment_kind", ["file", "url"]);

/** profiles.id FK → neon_auth.user.id is applied in drizzle/0000 migration SQL. */
export const profiles = pgTable("profiles", {
  id: uuid().primaryKey().notNull(),
  displayName: text("display_name"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .defaultNow()
    .notNull(),
  settings: jsonb("settings").default({}).notNull(),
});

export const workspaces = pgTable(
  "workspaces",
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    name: text().notNull(),
    icon: text(),
    color: text(),
    isDefault: boolean("is_default").default(false).notNull(),
    position: doublePrecision().default(0).notNull(),
    settings: jsonb().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("workspaces_owner_id_idx").on(table.ownerId)],
);

export const projects = pgTable(
  "projects",
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    parentProjectId: uuid("parent_project_id"),
    name: text().notNull(),
    icon: text(),
    color: text(),
    defaultView: projectDefaultView("default_view").default("list").notNull(),
    position: doublePrecision().default(0).notNull(),
    isArchived: boolean("is_archived").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("projects_workspace_id_idx").on(table.workspaceId),
    index("projects_parent_project_id_idx").on(table.parentProjectId),
    foreignKey({
      columns: [table.parentProjectId],
      foreignColumns: [table.id],
      name: "projects_parent_project_id_fkey",
    }).onDelete("cascade"),
  ],
);

export const sections = pgTable(
  "sections",
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text().notNull(),
    position: doublePrecision().default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("sections_project_id_idx").on(table.projectId)],
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    sectionId: uuid("section_id").references(() => sections.id, {
      onDelete: "set null",
    }),
    parentTaskId: uuid("parent_task_id"),
    title: text().notNull(),
    description: text(),
    dueDate: timestamp("due_date", { withTimezone: true, mode: "date" }),
    dueHasTime: boolean("due_has_time").default(false).notNull(),
    deadline: date("deadline"),
    priority: smallint().default(4).notNull(),
    estimatedMinutes: integer("estimated_minutes"),
    energy: taskEnergy("energy"),
    recurrenceRule: text("recurrence_rule"),
    isCompleted: boolean("is_completed").default(false).notNull(),
    completedAt: timestamp("completed_at", {
      withTimezone: true,
      mode: "date",
    }),
    position: doublePrecision().default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("tasks_workspace_id_idx").on(table.workspaceId),
    index("tasks_project_id_idx").on(table.projectId),
    index("tasks_section_id_idx").on(table.sectionId),
    index("tasks_parent_task_id_idx").on(table.parentTaskId),
    foreignKey({
      columns: [table.parentTaskId],
      foreignColumns: [table.id],
      name: "tasks_parent_task_id_fkey",
    }).onDelete("cascade"),
  ],
);

export const labels = pgTable(
  "labels",
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text().notNull(),
    color: text().notNull(),
  },
  (table) => [index("labels_workspace_id_idx").on(table.workspaceId)],
);

export const taskLabels = pgTable(
  "task_labels",
  {
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    labelId: uuid("label_id")
      .notNull()
      .references(() => labels.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.labelId] })],
);

export const reminders = pgTable(
  "reminders",
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    remindAt: timestamp("remind_at", { withTimezone: true, mode: "date" }),
    relativeOffsetMinutes: integer("relative_offset_minutes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("reminders_task_id_idx").on(table.taskId)],
);

export const savedFilters = pgTable(
  "saved_filters",
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text().notNull(),
    query: jsonb().notNull(),
    position: doublePrecision().default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("saved_filters_workspace_id_idx").on(table.workspaceId)],
);

export const taskAttachments = pgTable(
  "task_attachments",
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    kind: attachmentKind().notNull(),
    position: doublePrecision().default(0).notNull(),
    fileName: text("file_name"),
    mimeType: text("mime_type"),
    sizeBytes: integer("size_bytes"),
    blobUrl: text("blob_url"),
    blobPathname: text("blob_pathname"),
    url: text(),
    previewTitle: text("preview_title"),
    previewDescription: text("preview_description"),
    previewImageUrl: text("preview_image_url"),
    previewSiteName: text("preview_site_name"),
    previewFaviconUrl: text("preview_favicon_url"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("task_attachments_task_id_idx").on(table.taskId),
    index("task_attachments_workspace_id_idx").on(table.workspaceId),
  ],
);

export const apiTokens = pgTable(
  "api_tokens",
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    name: text().notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    defaultWorkspaceId: uuid("default_workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    lastUsedAt: timestamp("last_used_at", {
      withTimezone: true,
      mode: "date",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("api_tokens_user_id_idx").on(table.userId),
    index("api_tokens_token_hash_idx").on(table.tokenHash),
  ],
);

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
export type ApiToken = typeof apiTokens.$inferSelect;
export type NewApiToken = typeof apiTokens.$inferInsert;
export type Workspace = typeof workspaces.$inferSelect;
export type NewWorkspace = typeof workspaces.$inferInsert;
export type Project = typeof projects.$inferSelect;
export type Section = typeof sections.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type Label = typeof labels.$inferSelect;
export type Reminder = typeof reminders.$inferSelect;
export type SavedFilter = typeof savedFilters.$inferSelect;
export type TaskAttachment = typeof taskAttachments.$inferSelect;
export type NewTaskAttachment = typeof taskAttachments.$inferInsert;
