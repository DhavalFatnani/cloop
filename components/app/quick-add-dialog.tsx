"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRightIcon, Loader2Icon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip, EnergyChip, PriorityChip } from "@/components/ui/chip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectValueLabel } from "@/components/ui/select-value-label";
import { Skeleton } from "@/components/ui/skeleton";
import { useLabels } from "@/hooks/use-labels";
import { useParseTask } from "@/hooks/use-parse-task";
import { useProjects } from "@/hooks/use-projects";
import { createTaskWithOfflineSupport } from "@/lib/tasks/create-offline-aware";
import { isOfflineQueuedError } from "@/lib/offline/mutation-queue";
import { notifyMutationError } from "@/lib/offline/mutation-feedback";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { useQuickAddStore } from "@/stores/quick-add-store";
import {
  fromLocalDateTimeInputValue,
  toLocalDateTimeInputValue,
} from "@/lib/scheduling/format-local-datetime";
import { getLabelColorClass } from "@/lib/task-ui";
import {
  mergeSlashHints,
  parseSlashPrefixes,
  SLASH_COMMAND_HINTS,
} from "@/lib/composer/slash-commands";
import type { ParsedTaskPreview } from "@/lib/validations/parse-task";
import type { CreateTaskInput } from "@/lib/validations/task";
import { buildNameLabels, INBOX_PROJECT_LABELS } from "@/lib/ui/select-labels";
import { cn } from "@/lib/utils";

function PreviewField({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <span className="text-caption font-medium tracking-wide text-ink-muted uppercase">
        {label}
      </span>
      {children}
    </div>
  );
}

function ParsePreviewSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-full" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
      <Skeleton className="h-9 w-2/3" />
    </div>
  );
}

function SlashHintPill({ hint }: { hint: string }) {
  const [command, description] = hint.split(" — ");
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-0.5 text-caption text-ink-muted">
      <Kbd className="text-[10px]">{command}</Kbd>
      <span className="hidden sm:inline">{description}</span>
    </span>
  );
}

export function QuickAddDialog() {
  const open = useQuickAddStore((state) => state.open);
  const setOpen = useQuickAddStore((state) => state.setOpen);
  const toggleQuickAdd = useQuickAddStore((state) => state.toggle);
  const [rawInput, setRawInput] = useState("");
  const [preview, setPreview] = useState<ParsedTaskPreview | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspaces();
  const { projects } = useProjects();
  const { labels, createLabel } = useLabels(activeWorkspaceId);
  const { parseTask, isParsing } = useParseTask();

  const slashPreview = useMemo(
    () => parseSlashPrefixes(rawInput),
    [rawInput],
  );

  const projectLabels = useMemo(
    () => ({
      ...INBOX_PROJECT_LABELS,
      ...buildNameLabels(projects),
    }),
    [projects],
  );

  const reset = useCallback(() => {
    setRawInput("");
    setPreview(null);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "k" && (event.metaKey || event.ctrlKey) && !event.shiftKey) {
        event.preventDefault();
        toggleQuickAdd();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [toggleQuickAdd]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  async function handleParse() {
    const text = rawInput.trim();
    if (!text) return;

    if (!activeWorkspaceId) {
      toast.error("Select a workspace first");
      return;
    }

    const { remainder, hints } = parseSlashPrefixes(text);
    if (!remainder) {
      toast.error("Add a task title after slash commands");
      return;
    }

    try {
      const parsed = await parseTask({
        workspaceId: activeWorkspaceId,
        input: remainder,
      });
      setPreview(mergeSlashHints(parsed, hints));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to parse");
    }
  }

  function updatePreview(patch: Partial<ParsedTaskPreview>) {
    setPreview((current) => (current ? { ...current, ...patch } : current));
  }

  async function handleCreate() {
    if (!preview || !activeWorkspaceId) return;

    setIsSaving(true);
    try {
      const labelIds: string[] = [];
      const resolvedLabels = [];
      for (const name of preview.labelNames) {
        const existing = labels.find(
          (label) => label.name.toLowerCase() === name.toLowerCase(),
        );
        if (existing) {
          labelIds.push(existing.id);
          resolvedLabels.push(existing);
        } else {
          try {
            const created = await createLabel({
              workspaceId: activeWorkspaceId,
              name,
            });
            labelIds.push(created.id);
            resolvedLabels.push(created);
          } catch (error) {
            if (!isOfflineQueuedError(error)) throw error;
            const optimisticLabel = {
              id: `optimistic-${crypto.randomUUID()}`,
              workspaceId: activeWorkspaceId,
              name,
              color: "teal" as const,
            };
            labelIds.push(optimisticLabel.id);
            resolvedLabels.push(optimisticLabel);
          }
        }
      }

      const body: CreateTaskInput = {
        workspaceId: activeWorkspaceId,
        title: preview.title.trim(),
        projectId: preview.projectId,
        dueDate: preview.dueDate,
        dueHasTime: preview.dueHasTime,
        deadline: preview.deadline,
        priority: preview.priority,
        estimatedMinutes: preview.estimatedMinutes,
        energy: preview.energy,
        recurrenceRule: preview.recurrenceRule,
        labelIds,
      };

      const { task, queued } = await createTaskWithOfflineSupport(
        queryClient,
        body,
        resolvedLabels,
      );

      const destination = preview.projectName ?? "Inbox";
      if (queued) {
        toast.message(
          `Added "${preview.title}" offline — will sync to ${destination} when you're back online`,
        );
      } else {
        toast.success(`Added "${preview.title}" to ${destination}`);
      }
      setOpen(false);

      // Avoid route transitions while offline — they can trigger failed document
      // loads before the client router takes over.
      if (!queued) {
        if (task.projectId) {
          router.push(`/projects/${task.projectId}`);
        } else {
          router.push("/inbox");
        }
      }
    } catch (error) {
      notifyMutationError(error, "Failed to create task");
    } finally {
      setIsSaving(false);
    }
  }

  const hasBody = isParsing || !!preview;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) reset();
      }}
    >
      <DialogContent
        className={cn(
          "left-1/2 top-[14%] flex max-h-[min(86vh,760px)] w-full max-w-xl -translate-x-1/2 translate-y-0 flex-col gap-0 overflow-hidden p-0",
          "sm:max-w-xl",
        )}
      >
        <DialogHeader className="shrink-0 space-y-1 border-b border-border px-4 py-3 pr-12">
          <DialogTitle className="flex items-center gap-2 font-display text-h3">
            <SparklesIcon className="size-4 text-accent" strokeWidth={1.5} />
            Quick add
          </DialogTitle>
          <DialogDescription className="text-caption text-ink-muted">
            Natural language or slash commands — press{" "}
            <Kbd className="mx-0.5">↵</Kbd> to parse, then create.
          </DialogDescription>
        </DialogHeader>

        <div className="shrink-0 border-b border-border bg-surface/50 px-4 py-3">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={rawInput}
              onChange={(event) => {
                setRawInput(event.target.value);
                if (preview) setPreview(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  if (preview) {
                    void handleCreate();
                  } else {
                    void handleParse();
                  }
                }
              }}
              placeholder="/today /p1 Email landlord #home"
              autoComplete="off"
              autoCapitalize="sentences"
              enterKeyHint="done"
              className="h-10 flex-1 bg-paper text-base"
              disabled={isParsing || isSaving}
              aria-label="Task description"
            />
            <Button
              type="button"
              variant="secondary"
              className="shrink-0"
              onClick={() => void handleParse()}
              disabled={!rawInput.trim() || isParsing || isSaving}
            >
              {isParsing ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <>
                  Parse
                  <ArrowRightIcon className="size-3.5 opacity-60" />
                </>
              )}
            </Button>
          </div>

          {slashPreview.hints.forceInbox ||
          slashPreview.hints.priority ||
          slashPreview.hints.dueDate ||
          (slashPreview.hints.labelNames?.length ?? 0) > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {slashPreview.hints.dueDate ? (
                <Chip variant="soft" className="text-caption">
                  Due set
                </Chip>
              ) : null}
              {slashPreview.hints.priority ? (
                <PriorityChip
                  priority={slashPreview.hints.priority as 1 | 2 | 3 | 4}
                />
              ) : null}
              {slashPreview.hints.forceInbox ? (
                <Chip variant="soft" className="text-caption">
                  Inbox
                </Chip>
              ) : null}
              {slashPreview.hints.labelNames?.map((name) => (
                <Chip key={name} variant="soft" className="text-caption">
                  #{name}
                </Chip>
              ))}
            </div>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {SLASH_COMMAND_HINTS.map((hint) => (
                <SlashHintPill key={hint} hint={hint} />
              ))}
            </div>
          )}
        </div>

        <ScrollArea className={cn("min-h-0 flex-1", hasBody ? "max-h-[50vh]" : "")}>
          <div className="px-4 py-4">
            {isParsing && <ParsePreviewSkeleton />}

            {!isParsing && !preview && (
              <p className="py-6 text-center text-caption text-ink-muted">
                Example:{" "}
                <span className="text-ink">
                  Review deck tomorrow 3pm p2 #work ~45m
                </span>
              </p>
            )}

            {preview && !isParsing && (
              <div className="space-y-4 rounded-xl border border-border bg-paper p-4 shadow-sm">
                {preview.fallbackReason && (
                  <p className="rounded-md border border-border bg-surface px-3 py-2 text-caption text-ink-muted">
                    {preview.fallbackReason}
                  </p>
                )}

                <PreviewField label="Title">
                  <Input
                    value={preview.title}
                    onChange={(event) =>
                      updatePreview({ title: event.target.value })
                    }
                    className="bg-surface text-base font-medium"
                  />
                </PreviewField>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <PreviewField label="Due">
                    <Input
                      type="datetime-local"
                      value={
                        preview.dueDate
                          ? toLocalDateTimeInputValue(new Date(preview.dueDate))
                          : ""
                      }
                      onChange={(event) =>
                        updatePreview({
                          dueDate: event.target.value
                            ? fromLocalDateTimeInputValue(event.target.value)
                            : null,
                          dueHasTime: !!event.target.value,
                        })
                      }
                      className="bg-surface tabular-nums"
                    />
                  </PreviewField>

                  <PreviewField label="Deadline">
                    <Input
                      type="date"
                      value={preview.deadline ?? ""}
                      onChange={(event) =>
                        updatePreview({
                          deadline: event.target.value || null,
                        })
                      }
                      className="bg-surface tabular-nums"
                    />
                  </PreviewField>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <PreviewField label="Priority">
                    <Select
                      value={String(preview.priority)}
                      onValueChange={(value) => {
                        if (!value) return;
                        updatePreview({
                          priority: Number.parseInt(value, 10) as 1 | 2 | 3 | 4,
                        });
                      }}
                    >
                      <SelectTrigger className="w-full bg-surface">
                        <SelectValue>
                          <PriorityChip
                            priority={preview.priority as 1 | 2 | 3 | 4}
                          />
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {([1, 2, 3, 4] as const).map((priority) => (
                          <SelectItem key={priority} value={String(priority)}>
                            <PriorityChip priority={priority} />
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </PreviewField>

                  <PreviewField label="Energy">
                    <Select
                      value={preview.energy ?? "none"}
                      onValueChange={(value) =>
                        updatePreview({
                          energy:
                            value === "none"
                              ? null
                              : (value as ParsedTaskPreview["energy"]),
                        })
                      }
                    >
                      <SelectTrigger className="w-full bg-surface">
                        <SelectValue>
                          {preview.energy ? (
                            <EnergyChip energy={preview.energy} />
                          ) : (
                            <span className="text-ink-muted">None</span>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        <SelectItem value="low">
                          <EnergyChip energy="low" />
                        </SelectItem>
                        <SelectItem value="medium">
                          <EnergyChip energy="medium" />
                        </SelectItem>
                        <SelectItem value="high">
                          <EnergyChip energy="high" />
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </PreviewField>

                  <PreviewField label="Duration (min)">
                    <Input
                      type="number"
                      min={1}
                      value={preview.estimatedMinutes ?? ""}
                      onChange={(event) =>
                        updatePreview({
                          estimatedMinutes: event.target.value
                            ? Number.parseInt(event.target.value, 10)
                            : null,
                        })
                      }
                      className="bg-surface tabular-nums"
                      placeholder="—"
                    />
                  </PreviewField>
                </div>

                <PreviewField label="Project">
                  <Select
                    value={preview.projectId ?? "inbox"}
                    onValueChange={(value) => {
                      if (value === "inbox") {
                        updatePreview({ projectId: null, projectName: null });
                        return;
                      }
                      const project = projects.find((item) => item.id === value);
                      updatePreview({
                        projectId: value,
                        projectName: project?.name ?? null,
                      });
                    }}
                  >
                    <SelectTrigger className="w-full bg-surface">
                      <SelectValue>
                        <SelectValueLabel
                          value={preview.projectId ?? "inbox"}
                          labels={projectLabels}
                          placeholder="Inbox"
                        />
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inbox">Inbox</SelectItem>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </PreviewField>

                {preview.recurrenceRule && (
                  <PreviewField label="Recurrence">
                    <Input
                      value={preview.recurrenceRule}
                      onChange={(event) =>
                        updatePreview({ recurrenceRule: event.target.value || null })
                      }
                      className="bg-surface font-mono text-caption"
                    />
                  </PreviewField>
                )}

                {preview.labelNames.length > 0 && (
                  <PreviewField label="Labels">
                    <div className="flex flex-wrap gap-1.5">
                      {preview.labelNames.map((name) => {
                        const existing = labels.find(
                          (label) =>
                            label.name.toLowerCase() === name.toLowerCase(),
                        );
                        return (
                          <Chip
                            key={name}
                            variant="soft"
                            className={
                              existing
                                ? getLabelColorClass(existing.color)
                                : "border-dashed border-border text-ink-muted"
                            }
                          >
                            {name}
                            {!existing && " (new)"}
                          </Chip>
                        );
                      })}
                    </div>
                  </PreviewField>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-caption text-ink-muted">
            <Kbd>↵</Kbd>{" "}
            {preview ? "Create task" : "Parse"}
            <span className="mx-2 text-border">·</span>
            <Kbd>Esc</Kbd> close
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleCreate()}
              disabled={!preview || isSaving || isParsing}
            >
              {isSaving ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  Creating…
                </>
              ) : (
                "Create task"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
