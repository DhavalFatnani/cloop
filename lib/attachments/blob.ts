import { del, put } from "@vercel/blob";
import { randomUUID } from "crypto";

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

const BLOB_ACCESS =
  process.env.BLOB_ACCESS === "public" ? "public" : "private";

const EXTENSION_MIME: Record<string, string> = {
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/markdown",
  csv: "text/csv",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
};

const ALLOWED_MIME_PREFIXES = ["image/"] as const;

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

export function isAllowedAttachmentMimeType(mimeType: string): boolean {
  if (ALLOWED_MIME_PREFIXES.some((prefix) => mimeType.startsWith(prefix))) {
    return true;
  }
  return ALLOWED_MIME_TYPES.has(mimeType);
}

function resolveMimeType(file: File): string {
  if (file.type && file.type !== "application/octet-stream") {
    return file.type;
  }
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext && EXTENSION_MIME[ext]) {
    return EXTENSION_MIME[ext];
  }
  return file.type || "application/octet-stream";
}

function sanitizeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "file";
  const cleaned = base.replace(/[^\w.\-()+\s]/g, "_").trim();
  return cleaned.slice(0, 180) || "file";
}

export type UploadedTaskFile = {
  url: string;
  pathname: string;
  contentType: string;
  size: number;
};

export async function uploadTaskFile(input: {
  taskId: string;
  workspaceId: string;
  file: File;
}): Promise<UploadedTaskFile> {
  const { taskId, workspaceId, file } = input;

  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error(`File exceeds ${MAX_ATTACHMENT_BYTES / (1024 * 1024)} MB limit`);
  }

  const contentType = resolveMimeType(file);
  if (!isAllowedAttachmentMimeType(contentType)) {
    throw new Error("File type not allowed");
  }

  const safeName = sanitizeFileName(file.name);
  const pathname = `workspaces/${workspaceId}/tasks/${taskId}/${randomUUID()}-${safeName}`;

  const blob = await put(pathname, file, {
    access: BLOB_ACCESS,
    contentType,
    addRandomSuffix: false,
  });

  return {
    url: blob.url,
    pathname: blob.pathname,
    contentType,
    size: file.size,
  };
}

export async function deleteTaskFile(pathname: string): Promise<void> {
  await del(pathname);
}
