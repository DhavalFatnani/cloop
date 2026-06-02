CREATE TYPE "public"."attachment_kind" AS ENUM('file', 'url');--> statement-breakpoint
CREATE TABLE "task_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"workspace_id" uuid NOT NULL,
	"kind" "attachment_kind" NOT NULL,
	"position" double precision DEFAULT 0 NOT NULL,
	"file_name" text,
	"mime_type" text,
	"size_bytes" integer,
	"blob_url" text,
	"blob_pathname" text,
	"url" text,
	"preview_title" text,
	"preview_description" text,
	"preview_image_url" text,
	"preview_site_name" text,
	"preview_favicon_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "task_attachments" ADD CONSTRAINT "task_attachments_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_attachments" ADD CONSTRAINT "task_attachments_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_attachments_task_id_idx" ON "task_attachments" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "task_attachments_workspace_id_idx" ON "task_attachments" USING btree ("workspace_id");
