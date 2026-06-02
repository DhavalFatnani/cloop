"use client";

import {
  ExternalLinkIcon,
  FileIcon,
  FileTextIcon,
  ImageIcon,
  XIcon,
} from "lucide-react";
import type { TaskAttachment } from "@/lib/db";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number | null): string {
  if (bytes == null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileIcon(mimeType: string | null) {
  if (mimeType?.startsWith("image/")) {
    return ImageIcon;
  }
  if (
    mimeType === "application/pdf" ||
    mimeType?.includes("word") ||
    mimeType?.includes("text")
  ) {
    return FileTextIcon;
  }
  return FileIcon;
}

type AttachmentCardProps = {
  taskId: string;
  attachment: TaskAttachment;
  onRemove: (attachmentId: string) => void;
  removing?: boolean;
};

export function AttachmentCard({
  taskId,
  attachment,
  onRemove,
  removing = false,
}: AttachmentCardProps) {
  if (attachment.kind === "url" && attachment.url) {
    return (
      <UrlAttachmentCard
        attachment={attachment}
        onRemove={onRemove}
        removing={removing}
      />
    );
  }

  const Icon = fileIcon(attachment.mimeType);
  const href =
    attachment.kind === "file"
      ? `/api/tasks/${taskId}/attachments/${attachment.id}/download`
      : (attachment.blobUrl ?? undefined);

  return (
    <div className="group flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-paper text-ink-muted">
        <Icon className="size-4" strokeWidth={1.5} />
      </div>
      <div className="min-w-0 flex-1">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-small font-medium text-ink hover:text-accent hover:underline"
          >
            {attachment.fileName ?? "File"}
          </a>
        ) : (
          <p className="truncate text-small font-medium text-ink">
            {attachment.fileName ?? "File"}
          </p>
        )}
        {attachment.sizeBytes != null && (
          <p className="text-caption text-ink-muted">
            {formatBytes(attachment.sizeBytes)}
          </p>
        )}
      </div>
      <IconButton
        aria-label="Remove attachment"
        variant="ghost"
        size="icon-xs"
        className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        disabled={removing}
        onClick={() => onRemove(attachment.id)}
      >
        <XIcon className="size-3.5" />
      </IconButton>
    </div>
  );
}

type UrlAttachmentCardProps = Omit<AttachmentCardProps, "taskId">;

function UrlAttachmentCard({
  attachment,
  onRemove,
  removing,
}: UrlAttachmentCardProps) {
  const url = attachment.url!;
  let hostname = url;
  try {
    hostname = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    // keep raw url
  }

  return (
    <div className="group relative overflow-hidden rounded-lg border border-border bg-surface">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex gap-3 p-3 pr-10 hover:bg-paper/60"
      >
        {attachment.previewImageUrl ? (
          <div className="size-16 shrink-0 overflow-hidden rounded-md border border-border bg-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={attachment.previewImageUrl}
              alt=""
              className="size-full object-cover"
            />
          </div>
        ) : (
          <div className="flex size-16 shrink-0 items-center justify-center rounded-md border border-border bg-paper">
            {attachment.previewFaviconUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={attachment.previewFaviconUrl}
                alt=""
                className="size-6"
              />
            ) : (
              <ExternalLinkIcon className="size-5 text-ink-muted" strokeWidth={1.5} />
            )}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-small font-medium text-ink">
            {attachment.previewTitle ?? hostname}
          </p>
          {attachment.previewDescription && (
            <p className="mt-0.5 line-clamp-2 text-caption text-ink-muted">
              {attachment.previewDescription}
            </p>
          )}
          <p className="mt-1 flex items-center gap-1 text-caption text-ink-muted">
            {attachment.previewFaviconUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={attachment.previewFaviconUrl}
                alt=""
                className="size-3.5 rounded-sm"
              />
            )}
            {attachment.previewSiteName ?? hostname}
          </p>
        </div>
      </a>
      <IconButton
        aria-label="Remove link"
        variant="ghost"
        size="icon-xs"
        className={cn(
          "absolute top-2 right-2 bg-surface/80 opacity-0 backdrop-blur-sm transition-opacity",
          "group-hover:opacity-100 focus-visible:opacity-100",
        )}
        disabled={removing}
        onClick={() => onRemove(attachment.id)}
      >
        <XIcon className="size-3.5" />
      </IconButton>
    </div>
  );
}
