import { calendarDateKey } from "@/lib/scheduling/dates";
import type { TaskWithLabels } from "@/lib/task-types";
import type { FocusWorkspaceLayout } from "@/lib/focus/candidates";

export type FocusSortBy =
  | "position"
  | "dueDate"
  | "priority"
  | "createdAt"
  | "estimatedMinutes";

export type FocusDueScope =
  | "all"
  | "overdue"
  | "today"
  | "upcoming"
  | "none";

export type FocusEnergy = "low" | "medium" | "high";

export type FocusTaskFilters = {
  search: string;
  priorities: number[];
  labelIds: string[];
  energies: FocusEnergy[];
  dueScope: FocusDueScope;
  projectId: string | null;
};

export const DEFAULT_FOCUS_FILTERS: FocusTaskFilters = {
  search: "",
  priorities: [],
  labelIds: [],
  energies: [],
  dueScope: "all",
  projectId: null,
};

export type FocusFilterContext = {
  asOf: string;
  tzOffset: number;
  upcomingDateKeys: Set<string>;
};

export function buildUpcomingDateKeys(
  asOf: string,
  days = 7,
): Set<string> {
  const keys = new Set<string>();
  const [y, m, d] = asOf.split("-").map(Number);
  const base = new Date(y, m - 1, d);
  for (let i = 1; i <= days; i++) {
    const next = new Date(base);
    next.setDate(base.getDate() + i);
    const key = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
    keys.add(key);
  }
  return keys;
}

function matchesDueScope(
  task: TaskWithLabels,
  dueScope: FocusDueScope,
  context: FocusFilterContext,
): boolean {
  if (dueScope === "all") return true;
  if (!task.dueDate) return dueScope === "none";

  const key = calendarDateKey(task.dueDate, context.tzOffset);
  if (dueScope === "overdue") return key < context.asOf;
  if (dueScope === "today") return key === context.asOf;
  if (dueScope === "upcoming") return context.upcomingDateKeys.has(key);
  return false;
}

export function matchesFocusFilters(
  task: TaskWithLabels,
  filters: FocusTaskFilters,
  context: FocusFilterContext,
): boolean {
  const term = filters.search.trim().toLowerCase();
  if (term && !task.title.toLowerCase().includes(term)) {
    return false;
  }

  if (
    filters.priorities.length > 0 &&
    !filters.priorities.includes(task.priority)
  ) {
    return false;
  }

  if (filters.labelIds.length > 0) {
    const taskLabelIds = new Set(task.labels.map((label) => label.id));
    if (!filters.labelIds.some((id) => taskLabelIds.has(id))) {
      return false;
    }
  }

  if (filters.energies.length > 0) {
    if (!task.energy || !filters.energies.includes(task.energy)) {
      return false;
    }
  }

  if (filters.projectId && task.projectId !== filters.projectId) {
    return false;
  }

  if (!matchesDueScope(task, filters.dueScope, context)) {
    return false;
  }

  return true;
}

export function filterFocusTasks(
  tasks: TaskWithLabels[],
  filters: FocusTaskFilters,
  context: FocusFilterContext,
): TaskWithLabels[] {
  return tasks.filter((task) => matchesFocusFilters(task, filters, context));
}

function toTime(value: Date | string | null | undefined): number {
  if (!value) return Number.MAX_SAFE_INTEGER;
  const date = typeof value === "string" ? new Date(value) : value;
  return date.getTime();
}

export function sortFocusTasks(
  tasks: TaskWithLabels[],
  sortBy: FocusSortBy,
  sortOrder: "asc" | "desc",
): TaskWithLabels[] {
  const multiplier = sortOrder === "desc" ? -1 : 1;

  return [...tasks].sort((a, b) => {
    let result = 0;

    switch (sortBy) {
      case "dueDate": {
        result = toTime(a.dueDate) - toTime(b.dueDate);
        break;
      }
      case "priority":
        result = a.priority - b.priority;
        break;
      case "createdAt":
        result = toTime(a.createdAt) - toTime(b.createdAt);
        break;
      case "estimatedMinutes": {
        const left = a.estimatedMinutes ?? Number.MAX_SAFE_INTEGER;
        const right = b.estimatedMinutes ?? Number.MAX_SAFE_INTEGER;
        result = left - right;
        break;
      }
      case "position":
      default:
        result = a.position - b.position;
        break;
    }

    if (result !== 0) return result * multiplier;
    return toTime(a.createdAt) - toTime(b.createdAt);
  });
}

function filterTaskList(
  tasks: TaskWithLabels[],
  filters: FocusTaskFilters,
  context: FocusFilterContext,
  sortBy: FocusSortBy,
  sortOrder: "asc" | "desc",
): TaskWithLabels[] {
  return sortFocusTasks(
    filterFocusTasks(tasks, filters, context),
    sortBy,
    sortOrder,
  );
}

export function applyFiltersToLayout(
  layout: FocusWorkspaceLayout,
  filters: FocusTaskFilters,
  context: FocusFilterContext,
  sortBy: FocusSortBy,
  sortOrder: "asc" | "desc",
): FocusWorkspaceLayout {
  const inbox = filterTaskList(layout.inbox, filters, context, sortBy, sortOrder);
  const overdue = filterTaskList(
    layout.overdue,
    filters,
    context,
    sortBy,
    sortOrder,
  );
  const today = filterTaskList(layout.today, filters, context, sortBy, sortOrder);
  const upcoming = layout.upcoming
    .map((day) => ({
      ...day,
      tasks: filterTaskList(day.tasks, filters, context, sortBy, sortOrder),
    }))
    .filter((day) => day.tasks.length > 0);

  const byProjectId = new Map<string, TaskWithLabels[]>();
  for (const [projectId, tasks] of layout.byProjectId) {
    const filtered = filterTaskList(tasks, filters, context, sortBy, sortOrder);
    if (filtered.length > 0) byProjectId.set(projectId, filtered);
  }

  return { inbox, overdue, today, upcoming, byProjectId };
}

export function sumEstimatedMinutes(tasks: TaskWithLabels[]): number {
  return tasks.reduce((sum, task) => sum + (task.estimatedMinutes ?? 0), 0);
}
