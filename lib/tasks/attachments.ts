import { and, asc, eq, inArray, sql } from "drizzle-orm";
import {
  db,
  taskAttachments,
  type TaskAttachment,
} from "@/lib/db";
import { deleteTaskFile, uploadTaskFile } from "@/lib/attachments/blob";
import { fetchLinkPreview } from "@/lib/attachments/link-preview";
import { NotFoundError } from "./errors";
import { requireTaskAccess } from "./tasks";

export async function getAttachmentCountsForTasks(
  taskIds: string[],
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (taskIds.length === 0) return map;

  const rows = await db
    .select({
      taskId: taskAttachments.taskId,
      count: sql<number>`count(*)::int`,
    })
    .from(taskAttachments)
    .where(inArray(taskAttachments.taskId, taskIds))
    .groupBy(taskAttachments.taskId);

  for (const row of rows) {
    map.set(row.taskId, row.count);
  }

  return map;
}

export async function getAttachmentsForTasks(
  taskIds: string[],
): Promise<Map<string, TaskAttachment[]>> {
  const map = new Map<string, TaskAttachment[]>();
  if (taskIds.length === 0) return map;

  const rows = await db
    .select()
    .from(taskAttachments)
    .where(inArray(taskAttachments.taskId, taskIds))
    .orderBy(asc(taskAttachments.position), asc(taskAttachments.createdAt));

  for (const row of rows) {
    const existing = map.get(row.taskId) ?? [];
    existing.push(row);
    map.set(row.taskId, existing);
  }

  return map;
}

async function nextAttachmentPosition(taskId: string): Promise<number> {
  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${taskAttachments.position}), -1)` })
    .from(taskAttachments)
    .where(eq(taskAttachments.taskId, taskId));

  return (row?.max ?? -1) + 1;
}

export async function listTaskAttachments(
  userId: string,
  taskId: string,
): Promise<TaskAttachment[]> {
  await requireTaskAccess(userId, taskId);

  return db
    .select()
    .from(taskAttachments)
    .where(eq(taskAttachments.taskId, taskId))
    .orderBy(asc(taskAttachments.position), asc(taskAttachments.createdAt));
}

export async function getTaskAttachment(
  userId: string,
  taskId: string,
  attachmentId: string,
): Promise<TaskAttachment> {
  await requireTaskAccess(userId, taskId);

  const [attachment] = await db
    .select()
    .from(taskAttachments)
    .where(
      and(
        eq(taskAttachments.id, attachmentId),
        eq(taskAttachments.taskId, taskId),
      ),
    )
    .limit(1);

  if (!attachment) {
    throw new NotFoundError("Attachment not found");
  }

  return attachment;
}

export async function createFileAttachment(
  userId: string,
  taskId: string,
  file: File,
): Promise<TaskAttachment> {
  const task = await requireTaskAccess(userId, taskId);

  const uploaded = await uploadTaskFile({
    taskId,
    workspaceId: task.workspaceId,
    file,
  });

  const position = await nextAttachmentPosition(taskId);

  const [attachment] = await db
    .insert(taskAttachments)
    .values({
      taskId,
      workspaceId: task.workspaceId,
      kind: "file",
      position,
      fileName: file.name,
      mimeType: uploaded.contentType,
      sizeBytes: uploaded.size,
      blobUrl: uploaded.url,
      blobPathname: uploaded.pathname,
    })
    .returning();

  return attachment;
}

export async function createUrlAttachment(
  userId: string,
  taskId: string,
  url: string,
): Promise<TaskAttachment> {
  const task = await requireTaskAccess(userId, taskId);
  const preview = await fetchLinkPreview(url);
  const position = await nextAttachmentPosition(taskId);

  const [attachment] = await db
    .insert(taskAttachments)
    .values({
      taskId,
      workspaceId: task.workspaceId,
      kind: "url",
      position,
      url: preview.url,
      previewTitle: preview.title,
      previewDescription: preview.description,
      previewImageUrl: preview.imageUrl,
      previewSiteName: preview.siteName,
      previewFaviconUrl: preview.faviconUrl,
    })
    .returning();

  return attachment;
}

export async function deleteTaskAttachment(
  userId: string,
  taskId: string,
  attachmentId: string,
): Promise<void> {
  await requireTaskAccess(userId, taskId);

  const [attachment] = await db
    .select()
    .from(taskAttachments)
    .where(
      and(
        eq(taskAttachments.id, attachmentId),
        eq(taskAttachments.taskId, taskId),
      ),
    )
    .limit(1);

  if (!attachment) {
    throw new NotFoundError("Attachment not found");
  }

  if (attachment.kind === "file" && attachment.blobPathname) {
    try {
      await deleteTaskFile(attachment.blobPathname);
    } catch {
      // Blob may already be gone; still remove DB row.
    }
  }

  await db
    .delete(taskAttachments)
    .where(eq(taskAttachments.id, attachmentId));
}
