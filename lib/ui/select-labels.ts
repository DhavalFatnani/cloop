import type { ReactNode } from "react";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function looksLikeUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

/** Turn internal select values (e.g. dueDate) into readable text when no label map exists. */
export function humanizeSelectValue(value: string): string {
  const spaced = value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function resolveSelectLabel(
  value: string | null | undefined,
  labels: Record<string, ReactNode>,
  placeholder = "Select…",
): ReactNode {
  if (!value) return placeholder;

  if (Object.prototype.hasOwnProperty.call(labels, value)) {
    return labels[value];
  }

  if (looksLikeUuid(value)) {
    return placeholder;
  }

  return humanizeSelectValue(value);
}

export function buildSelectLabels(
  entries: Array<{ value: string; label: ReactNode }>,
): Record<string, ReactNode> {
  return Object.fromEntries(entries.map((entry) => [entry.value, entry.label]));
}

export function buildNameLabels(
  items: Array<{ id: string; name: string }>,
  options?: { allValue?: string; allLabel?: string },
): Record<string, ReactNode> {
  const labels: Record<string, ReactNode> = {};

  if (options?.allValue && options.allLabel) {
    labels[options.allValue] = options.allLabel;
  }

  for (const item of items) {
    labels[item.id] = item.name;
  }

  return labels;
}

export const SORT_BY_LABELS: Record<string, ReactNode> = {
  position: "Manual",
  dueDate: "Due date",
  priority: "Priority",
  createdAt: "Created",
  estimatedMinutes: "Duration",
};

export const SORT_ORDER_LABELS: Record<string, ReactNode> = {
  asc: "Ascending",
  desc: "Descending",
};

export const FOCUS_DUE_SCOPE_LABELS: Record<string, ReactNode> = {
  all: "Any date",
  overdue: "Overdue",
  today: "Today",
  upcoming: "Upcoming",
  none: "No date",
};

export const REMINDER_MODE_LABELS: Record<string, ReactNode> = {
  relative: "Before due",
  absolute: "Specific time",
};

export const FILTER_ANY_LABELS: Record<string, ReactNode> = {
  any: "Any",
};

export const FILTER_PROJECT_LABELS: Record<string, ReactNode> = {
  any: "Any project",
  all: "All projects",
};

export const FILTER_LABEL_LABELS: Record<string, ReactNode> = {
  any: "Any label",
};

export const ENERGY_FILTER_LABELS: Record<string, ReactNode> = {
  any: "Any",
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const PRIORITY_FILTER_LABELS: Record<string, ReactNode> = {
  any: "Any",
  "1": "P1",
  "2": "P2",
  "3": "P3",
  "4": "P4",
};

export const INBOX_PROJECT_LABELS: Record<string, ReactNode> = {
  inbox: "Inbox",
};
