import type { LabelColor } from "@/lib/validations/label";

export type TaskDueTone = "default" | "warning" | "danger";

export type TaskStateFlags = {
  overdue: boolean;
  dueSoon: boolean;
  dueToday: boolean;
  deadlineOverdue: boolean;
  recurring: boolean;
  snoozed: boolean;
  blocked: boolean;
};

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dayDiff(from: Date, to: Date): number {
  return Math.round(
    (startOfDay(to).getTime() - startOfDay(from).getTime()) /
      (1000 * 60 * 60 * 24),
  );
}

export function getTaskStateFlags(
  task: {
    id?: string;
    dueDate: Date | string | null;
    deadline: string | null;
    isCompleted: boolean;
    recurrenceRule: string | null;
    parentTaskId?: string | null;
  },
  now = new Date(),
  options?: { snoozed?: boolean; blocked?: boolean },
): TaskStateFlags {
  const overdue = isOverdue(task.dueDate, task.isCompleted);
  const dueSoon =
    !task.isCompleted &&
    !overdue &&
    task.dueDate !== null &&
    dayDiff(now, typeof task.dueDate === "string" ? new Date(task.dueDate) : task.dueDate) <=
      1;
  const dueToday =
    !task.isCompleted &&
    task.dueDate !== null &&
    dayDiff(
      now,
      typeof task.dueDate === "string" ? new Date(task.dueDate) : task.dueDate,
    ) === 0;

  return {
    overdue,
    dueSoon,
    dueToday,
    deadlineOverdue: isDeadlineOverdue(task.deadline, task.isCompleted),
    recurring: Boolean(task.recurrenceRule),
    snoozed: options?.snoozed ?? false,
    blocked: options?.blocked ?? false,
  };
}

export function getDueChipTone(flags: TaskStateFlags): TaskDueTone {
  if (flags.overdue) return "danger";
  if (flags.dueToday || flags.dueSoon) return "warning";
  return "default";
}

export function formatDueDate(
  dueDate: Date | string | null,
  dueHasTime: boolean,
): string | null {
  if (!dueDate) return null;
  const date = typeof dueDate === "string" ? new Date(dueDate) : dueDate;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays === 0) {
    return dueHasTime
      ? `Today ${date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`
      : "Today";
  }
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays < 0) return `${Math.abs(diffDays)}d overdue`;

  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatDeadline(deadline: string | null): string | null {
  if (!deadline) return null;
  const date = new Date(`${deadline}T12:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due tomorrow";
  if (diffDays < 0) return `${Math.abs(diffDays)}d past deadline`;

  return `Due ${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

export function isOverdue(
  dueDate: Date | string | null,
  isCompleted: boolean,
): boolean {
  if (!dueDate || isCompleted) return false;
  const date = typeof dueDate === "string" ? new Date(dueDate) : dueDate;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return target.getTime() < today.getTime();
}

export function isDeadlineOverdue(
  deadline: string | null,
  isCompleted: boolean,
): boolean {
  if (!deadline || isCompleted) return false;
  const date = new Date(`${deadline}T12:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return target.getTime() < today.getTime();
}

export const LABEL_COLOR_CLASS: Record<LabelColor, string> = {
  teal: "bg-accent-subtle text-accent border-transparent",
  blue: "bg-info-soft text-info border-transparent",
  amber: "bg-warning-soft text-warning border-transparent",
  rose: "bg-danger-soft text-danger border-transparent",
  violet: "bg-priority-3/12 text-priority-3 border-transparent",
  slate: "bg-muted text-priority-4 border-transparent",
  orange: "bg-priority-2/12 text-priority-2 border-transparent",
  lime: "bg-energy-high/12 text-energy-high border-transparent",
};

export function getLabelColorClass(color: string): string {
  if (color in LABEL_COLOR_CLASS) {
    return LABEL_COLOR_CLASS[color as LabelColor];
  }
  return LABEL_COLOR_CLASS.teal;
}

export function formatEstimatedMinutes(minutes: number | null): string | null {
  if (!minutes) return null;
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder > 0 ? `${hours}h ${remainder}m` : `${hours}h`;
}
