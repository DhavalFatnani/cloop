"use client";

import { useRef, useState } from "react";
import { LinkIcon, Loader2Icon, PaperclipIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { AttachmentCard } from "@/components/tasks/attachment-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useTaskAttachments } from "@/hooks/use-task-attachments";
import { cn } from "@/lib/utils";

type TaskAttachmentsFieldProps = {
  taskId: string;
};

export function TaskAttachmentsField({ taskId }: TaskAttachmentsFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlValue, setUrlValue] = useState("");
  const [uploadingNames, setUploadingNames] = useState<string[]>([]);

  const {
    attachments,
    isLoading,
    uploadFile,
    addUrl,
    removeAttachment,
    isAddingUrl,
  } = useTaskAttachments(taskId);

  async function handleFiles(files: FileList | File[]) {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      toast.error("Uploads require an internet connection");
      return;
    }

    const list = Array.from(files);
    for (const file of list) {
      setUploadingNames((current) => [...current, file.name]);
      try {
        await uploadFile(file);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to upload file",
        );
      } finally {
        setUploadingNames((current) =>
          current.filter((name) => name !== file.name),
        );
      }
    }
  }

  async function handleAddUrl() {
    const trimmed = urlValue.trim();
    if (!trimmed) return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      toast.error("Adding links requires an internet connection");
      return;
    }

    try {
      await addUrl(trimmed);
      setUrlValue("");
      setShowUrlInput(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add link",
      );
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-caption font-medium tracking-wide text-ink-muted uppercase">
          Attachments
          {attachments.length > 0 && (
            <span className="ml-1.5 normal-case tracking-normal text-ink-secondary">
              ({attachments.length})
            </span>
          )}
        </p>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => fileInputRef.current?.click()}
          >
            <PaperclipIcon className="size-4" strokeWidth={1.5} />
            File
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setShowUrlInput((value) => !value)}
          >
            <LinkIcon className="size-4" strokeWidth={1.5} />
            Link
          </Button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        accept="image/*,.pdf,.txt,.md,.csv,.doc,.docx,.xls,.xlsx"
        onChange={(event) => {
          if (event.target.files?.length) {
            void handleFiles(event.target.files);
            event.target.value = "";
          }
        }}
      />

      {showUrlInput && (
        <div className="flex gap-2">
          <Input
            type="url"
            placeholder="https://…"
            value={urlValue}
            onChange={(event) => setUrlValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void handleAddUrl();
              }
            }}
            className="bg-surface"
            autoFocus
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!urlValue.trim() || isAddingUrl}
            onClick={() => void handleAddUrl()}
          >
            {isAddingUrl ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <PlusIcon className="size-4" strokeWidth={1.5} />
            )}
            Add
          </Button>
        </div>
      )}

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          if (event.dataTransfer.files.length > 0) {
            void handleFiles(event.dataTransfer.files);
          }
        }}
        className={cn(
          "rounded-lg border border-dashed transition-colors",
          dragOver
            ? "border-accent bg-accent-subtle/40"
            : "border-border bg-paper/40",
          attachments.length === 0 &&
            uploadingNames.length === 0 &&
            !isLoading &&
            "px-4 py-6 text-center",
        )}
      >
        {isLoading ? (
          <div className="space-y-2 p-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : attachments.length === 0 && uploadingNames.length === 0 ? (
          <p className="text-small text-ink-muted">
            Drop files here or use File / Link above
          </p>
        ) : (
          <ul className="space-y-2 p-2">
            {attachments.map((attachment) => (
              <li key={attachment.id}>
                <AttachmentCard
                  taskId={taskId}
                  attachment={attachment}
                  onRemove={(id) => void removeAttachment(id)}
                />
              </li>
            ))}
            {uploadingNames.map((name) => (
              <li
                key={name}
                className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-small text-ink-muted"
              >
                <Loader2Icon className="size-4 shrink-0 animate-spin" />
                <span className="truncate">Uploading {name}…</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
