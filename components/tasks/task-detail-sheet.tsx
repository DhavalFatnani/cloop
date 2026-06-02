"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PlusIcon, TargetIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { RecurrenceField } from "@/components/tasks/recurrence-field";
import { RemindersField } from "@/components/tasks/reminders-field";
import { TaskAttachmentsField } from "@/components/tasks/task-attachments-field";
import { TaskDescriptionMarkdown } from "@/components/tasks/task-description-markdown";
import { TaskRow } from "@/components/tasks/task-row";
import { Button } from "@/components/ui/button";
import { Chip, EnergyChip, PriorityChip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SelectValueLabel } from "@/components/ui/select-value-label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { LoopCheckbox } from "@/components/ui/checkbox";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLabels } from "@/hooks/use-labels";
import { useSubtasks, useTask } from "@/hooks/use-tasks";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { useTaskDetailStore } from "@/stores/task-detail-store";
import { openFocusFromTask } from "@/stores/focus-mode-store";
import { fadeInUp } from "@/lib/motion";
import {
  fromLocalDateInputValue,
  fromLocalDateTimeInputValue,
  toLocalDateInputValue,
  toLocalDateTimeInputValue,
} from "@/lib/scheduling/format-local-datetime";
import { getLabelColorClass } from "@/lib/task-ui";
import { buildSelectLabels } from "@/lib/ui/select-labels";
import type { TaskWithLabels } from "@/lib/task-types";
import { cn } from "@/lib/utils";

import type { UpdateTaskInput } from "@/lib/validations/task";
import {
  LABEL_COLORS,
  type LabelColor,
} from "@/lib/validations/label";
import type { Label as LabelRecord } from "@/lib/db";

function DetailField({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <label
        htmlFor={htmlFor}
        className="text-caption font-medium tracking-wide text-ink-muted uppercase"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function DetailSection({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      {title ? (
        <h3 className="text-small font-medium text-ink-secondary">{title}</h3>
      ) : null}
      {children}
    </section>
  );
}

function TaskDetailSkeleton() {
  return (
    <>
      <SheetHeader>
        <div className="flex items-start gap-3 pr-10">
          <Skeleton className="size-[22px] shrink-0 rounded-full" />
          <Skeleton className="h-8 w-3/4" />
        </div>
      </SheetHeader>
      <SheetBody className="space-y-6">
        <Skeleton className="h-24 w-full rounded-lg" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-10 w-full" />
      </SheetBody>
    </>
  );
}

function TaskDetailForm({
  task,
  labels,
  subtasks,
  onUpdate,
  onComplete,
  onDelete,
  onCreateSubtask,
  onUpdateSubtask,
  onCompleteSubtask,
  onDeleteSubtask,
  onCreateLabel,
}: {
  task: TaskWithLabels;
  labels: LabelRecord[];
  subtasks: TaskWithLabels[];
  onUpdate: (input: UpdateTaskInput) => Promise<void>;
  onComplete: (isCompleted: boolean) => Promise<void>;
  onDelete: () => Promise<void>;
  onCreateSubtask: (title: string) => Promise<void>;
  onUpdateSubtask: (id: string, title: string) => Promise<void>;
  onCompleteSubtask: (id: string, isCompleted: boolean) => Promise<void>;
  onDeleteSubtask: (id: string) => Promise<void>;
  onCreateLabel: (input: { name: string; color: LabelColor }) => Promise<void>;
}) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [labelDraft, setLabelDraft] = useState("");
  const [labelColor, setLabelColor] = useState<LabelColor>("teal");

  const labelColorLabels = useMemo(
    () =>
      buildSelectLabels(
        LABEL_COLORS.map((color) => ({
          value: color,
          label: (
            <span
              className={cn(
                "inline-flex h-5 items-center rounded-full px-2 text-caption capitalize",
                getLabelColorClass(color),
              )}
            >
              {color}
            </span>
          ),
        })),
      ),
    [],
  );

  async function saveField(input: Parameters<typeof onUpdate>[0]) {
    try {
      await onUpdate(input);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    }
  }

  // Track current vs last-committed values so we can flush pending title/notes
  // edits if the sheet closes (Esc, backdrop, X) before the input's blur fires.
  const titleRef = useRef(title);
  titleRef.current = title;
  const descriptionRef = useRef(description);
  descriptionRef.current = description;
  const committedTitleRef = useRef(task.title);
  const committedDescriptionRef = useRef(task.description ?? "");

  useEffect(() => {
    return () => {
      const nextTitle = titleRef.current.trim();
      if (nextTitle && nextTitle !== committedTitleRef.current) {
        void onUpdate({ title: nextTitle });
      }
      const nextDescription = descriptionRef.current;
      if (nextDescription !== committedDescriptionRef.current) {
        void onUpdate({ description: nextDescription.trim() || null });
      }
    };
    // Flush once on unmount; refs hold the latest values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleLabel(labelId: string) {
    const current = task.labels.map((label) => label.id);
    const next = current.includes(labelId)
      ? current.filter((id) => id !== labelId)
      : [...current, labelId];
    void saveField({ labelIds: next });
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle className="sr-only">Task details</SheetTitle>
        <div className="flex items-start gap-3 pr-10">
          <LoopCheckbox
            checked={task.isCompleted}
            onCheckedChange={(checked) => onComplete(checked)}
            aria-label={`Complete ${task.title}`}
          />
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={() => {
              const next = title.trim();
              if (next && next !== committedTitleRef.current) {
                committedTitleRef.current = next;
                void saveField({ title: next });
              }
            }}
            aria-label="Task title"
            className={cn(
              "font-display w-full min-w-0 bg-transparent text-h2 text-ink outline-none",
              "placeholder:text-ink-muted focus-visible:ring-3 focus-visible:ring-accent/30",
              task.isCompleted && "text-ink-muted line-through",
            )}
          />
        </div>
      </SheetHeader>

      <SheetBody>
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          animate="visible"
          className="space-y-6"
        >
          <DetailField label="Notes">
            <TaskDescriptionMarkdown
              value={description}
              onChange={setDescription}
              onBlur={() => {
                if (description !== committedDescriptionRef.current) {
                  committedDescriptionRef.current = description;
                  void saveField({
                    description: description.trim() || null,
                  });
                }
              }}
            />
          </DetailField>

          <TaskAttachmentsField taskId={task.id} />

          <Separator />

          <DetailSection title="Schedule">
            <DetailField label="Include due time">
              <Switch
                checked={task.dueHasTime}
                onCheckedChange={(checked) => {
                  void saveField({ dueHasTime: checked });
                }}
              />
            </DetailField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DetailField label="Due date" htmlFor="due-date">
                <Input
                  id="due-date"
                  type={task.dueHasTime ? "datetime-local" : "date"}
                  value={
                    task.dueDate
                      ? task.dueHasTime
                        ? toLocalDateTimeInputValue(new Date(task.dueDate))
                        : toLocalDateInputValue(new Date(task.dueDate))
                      : ""
                  }
                  onChange={(event) => {
                    void saveField({
                      dueDate: event.target.value
                        ? task.dueHasTime
                          ? fromLocalDateTimeInputValue(event.target.value)
                          : fromLocalDateInputValue(event.target.value)
                        : null,
                    });
                  }}
                  className="tabular-nums bg-surface"
                />
              </DetailField>
              <DetailField label="Deadline" htmlFor="deadline">
                <Input
                  id="deadline"
                  type="date"
                  value={task.deadline ?? ""}
                  onChange={(event) => {
                    void saveField({
                      deadline: event.target.value || null,
                    });
                  }}
                  className="tabular-nums bg-surface"
                />
              </DetailField>
            </div>
            <DetailField label="Repeat">
              <RecurrenceField
                value={task.recurrenceRule}
                onChange={(recurrenceRule) => {
                  void saveField({ recurrenceRule });
                }}
              />
            </DetailField>
            <DetailField label="Reminders">
              <RemindersField taskId={task.id} />
            </DetailField>
          </DetailSection>

          <Separator />

          <DetailSection title="Attributes">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DetailField label="Priority">
                <Select
                  value={String(task.priority)}
                  onValueChange={(value) => {
                    void saveField({ priority: Number(value) });
                  }}
                >
                  <SelectTrigger className="bg-surface">
                    <SelectValue>
                      <PriorityChip
                        priority={task.priority as 1 | 2 | 3 | 4}
                        size="sm"
                      />
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4].map((priority) => (
                      <SelectItem key={priority} value={String(priority)}>
                        <PriorityChip
                          priority={priority as 1 | 2 | 3 | 4}
                          size="sm"
                        />
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </DetailField>
              <DetailField label="Energy">
                <Select
                  value={task.energy ?? "none"}
                  onValueChange={(value) => {
                    void saveField({
                      energy:
                        value === "none"
                          ? null
                          : (value as "low" | "medium" | "high"),
                    });
                  }}
                >
                  <SelectTrigger className="bg-surface">
                    <SelectValue placeholder="None">
                      {task.energy ? (
                        <EnergyChip energy={task.energy} size="sm" />
                      ) : (
                        <span className="text-ink-muted">None</span>
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="low">
                      <EnergyChip energy="low" size="sm" />
                    </SelectItem>
                    <SelectItem value="medium">
                      <EnergyChip energy="medium" size="sm" />
                    </SelectItem>
                    <SelectItem value="high">
                      <EnergyChip energy="high" size="sm" />
                    </SelectItem>
                  </SelectContent>
                </Select>
              </DetailField>
            </div>

            <DetailField label="Estimated minutes" htmlFor="estimate">
              <Input
                id="estimate"
                type="number"
                min={1}
                placeholder="Minutes"
                value={task.estimatedMinutes ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  void saveField({
                    estimatedMinutes: value ? Number(value) : null,
                  });
                }}
                className="tabular-nums bg-surface"
              />
            </DetailField>
          </DetailSection>

          <Separator />

          <DetailField label="Labels">
            {labels.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {labels.map((label) => {
                  const selected = task.labels.some(
                    (item) => item.id === label.id,
                  );
                  return (
                    <Chip
                      key={label.id}
                      size="sm"
                      selected={selected}
                      onClick={() => toggleLabel(label.id)}
                      className={cn(
                        getLabelColorClass(label.color),
                        !selected && "opacity-45",
                      )}
                    >
                      {label.name}
                    </Chip>
                  );
                })}
              </div>
            ) : (
              <p className="text-small text-ink-muted">
                No labels in this workspace yet.
              </p>
            )}
            <form
              className="flex flex-wrap gap-2 pt-1"
              onSubmit={(event) => {
                event.preventDefault();
                const name = labelDraft.trim();
                if (!name) return;
                void onCreateLabel({ name, color: labelColor }).then(() => {
                  setLabelDraft("");
                });
              }}
            >
              <Input
                value={labelDraft}
                onChange={(event) => setLabelDraft(event.target.value)}
                placeholder="New label name…"
                className="h-8 min-w-[8rem] flex-1 bg-surface"
              />
              <Select
                value={labelColor}
                onValueChange={(value) => setLabelColor(value as LabelColor)}
              >
                <SelectTrigger className="h-8 w-[7rem] bg-surface">
                  <SelectValue>
                    <SelectValueLabel
                      value={labelColor}
                      labels={labelColorLabels}
                    />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {LABEL_COLORS.map((color) => (
                    <SelectItem key={color} value={color}>
                      <span
                        className={cn(
                          "inline-flex h-5 items-center rounded-full px-2 text-caption capitalize",
                          getLabelColorClass(color),
                        )}
                      >
                        {color}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" size="sm" variant="outline" disabled={!labelDraft.trim()}>
                <PlusIcon className="size-4" strokeWidth={1.5} />
                Add label
              </Button>
            </form>
          </DetailField>

          <Separator />

          <DetailSection title="Subtasks">
            <div className="overflow-hidden rounded-lg border border-border bg-paper">
              {subtasks.length > 0 && (
                <div className="border-b border-border px-1 py-1">
                  {subtasks.map((subtask) => (
                    <TaskRow
                      key={subtask.id}
                      task={subtask}
                      openDetailOnClick={false}
                      onComplete={(id, isCompleted) =>
                        onCompleteSubtask(id, isCompleted)
                      }
                      onTitleChange={(id, nextTitle) =>
                        onUpdateSubtask(id, nextTitle)
                      }
                      onDelete={(id) => onDeleteSubtask(id)}
                    />
                  ))}
                </div>
              )}
              <form
                className="flex gap-2 p-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!subtaskDraft.trim()) return;
                  void onCreateSubtask(subtaskDraft.trim()).then(() =>
                    setSubtaskDraft(""),
                  );
                }}
              >
                <Input
                  value={subtaskDraft}
                  onChange={(event) => setSubtaskDraft(event.target.value)}
                  placeholder="Add subtask…"
                  className="h-8 bg-surface"
                />
                <Button type="submit" size="sm" variant="outline">
                  <PlusIcon className="size-4" strokeWidth={1.5} />
                  Add
                </Button>
              </form>
            </div>
          </DetailSection>
        </motion.div>
      </SheetBody>

      <SheetFooter className="flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Button
          variant="outline"
          onClick={() => openFocusFromTask(task.id, task.title)}
        >
          <TargetIcon className="size-4" strokeWidth={1.5} />
          Focus
        </Button>
        <Button
          variant="ghost"
          className="justify-start text-danger hover:bg-danger-soft hover:text-danger sm:ml-auto"
          onClick={() => onDelete()}
        >
          <Trash2Icon className="size-4" strokeWidth={1.5} />
          Delete task
        </Button>
      </SheetFooter>
    </>
  );
}

export function TaskDetailSheet() {
  const taskId = useTaskDetailStore((state) => state.taskId);
  const closeTask = useTaskDetailStore((state) => state.closeTask);
  const isMobile = useIsMobile();
  const { activeWorkspaceId } = useWorkspaces();
  const { task, isLoading, updateTask, completeTask, deleteTask } =
    useTask(taskId);
  const { labels, createLabel } = useLabels(activeWorkspaceId);
  const { subtasks, createSubtask, updateSubtask, completeSubtask, deleteSubtask } =
    useSubtasks(activeWorkspaceId, taskId);

  async function handleDelete() {
    if (!task) return;
    try {
      await deleteTask(task.id);
      closeTask();
      toast.success("Task deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete");
    }
  }

  return (
    <Sheet
      open={!!taskId}
      onOpenChange={(open) => {
        if (!open) closeTask();
      }}
    >
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className="flex h-full max-h-[100dvh] flex-col gap-0 p-0 sm:max-w-lg"
      >
        <AnimatePresence mode="wait">
          {isLoading || !task ? (
            <TaskDetailSkeleton key="loading" />
          ) : (
            <TaskDetailForm
              key={task.id}
              task={task}
              labels={labels}
              subtasks={subtasks}
              onUpdate={async (input) => {
                await updateTask({ id: task.id, input });
              }}
              onComplete={async (isCompleted) => {
                await completeTask({ id: task.id, input: { isCompleted } });
              }}
              onDelete={handleDelete}
              onCreateSubtask={async (title) => {
                await createSubtask({
                  workspaceId: activeWorkspaceId!,
                  parentTaskId: task.id,
                  title,
                });
              }}
              onUpdateSubtask={async (id, title) => {
                await updateSubtask({ id, input: { title } });
              }}
              onCompleteSubtask={async (id, isCompleted) => {
                await completeSubtask({ id, input: { isCompleted } });
              }}
              onDeleteSubtask={async (id) => {
                try {
                  await deleteSubtask(id);
                  toast.success("Subtask deleted");
                } catch (error) {
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Failed to delete subtask",
                  );
                }
              }}
              onCreateLabel={async (input) => {
                if (!activeWorkspaceId) return;
                try {
                  await createLabel({
                    workspaceId: activeWorkspaceId,
                    name: input.name,
                    color: input.color,
                  });
                  toast.success(`Label "${input.name}" created`);
                } catch (error) {
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Failed to create label",
                  );
                }
              }}
            />
          )}
        </AnimatePresence>
      </SheetContent>
    </Sheet>
  );
}
