import { getClientSchedulingParams } from "@/lib/scheduling/client";
import {
  addCalendarDays,
  dueDateForDay,
} from "@/lib/scheduling/dates";
import type { ParsedTaskPreview } from "@/lib/validations/parse-task";

export type SlashHints = {
  priority?: number;
  dueDate?: string | null;
  dueHasTime?: boolean;
  forceInbox?: boolean;
  labelNames?: string[];
  moveProjectName?: string | null;
  reminderMinutes?: number;
};

const TOKEN = /^\/([a-z][a-z0-9_-]*(?::[^\s]+)?)\s*/i;

function dueIsoForDayKey(dateKey: string, dueHasTime: boolean): string {
  const { tzOffset } = getClientSchedulingParams();
  return dueDateForDay(dateKey, null, dueHasTime, tzOffset);
}

function parseReminderMinutes(raw: string): number | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return 60;

  const match = trimmed.match(/^(\d+)\s*(m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days)?$/);
  if (!match) return null;

  const amount = Number.parseInt(match[1]!, 10);
  const unit = match[2] ?? "m";
  if (unit.startsWith("h")) return amount * 60;
  if (unit.startsWith("d")) return amount * 60 * 24;
  return amount;
}

function applyToken(token: string, hints: SlashHints) {
  const lower = token.toLowerCase();

  if (lower === "today") {
    const { asOf } = getClientSchedulingParams();
    hints.dueDate = dueIsoForDayKey(asOf, false);
    hints.dueHasTime = false;
    return;
  }

  if (lower === "tomorrow") {
    const { asOf } = getClientSchedulingParams();
    hints.dueDate = dueIsoForDayKey(addCalendarDays(asOf, 1), false);
    hints.dueHasTime = false;
    return;
  }

  if (lower === "next-week" || lower === "nextweek") {
    const { asOf } = getClientSchedulingParams();
    hints.dueDate = dueIsoForDayKey(addCalendarDays(asOf, 7), false);
    hints.dueHasTime = false;
    return;
  }

  if (lower === "inbox") {
    hints.forceInbox = true;
    return;
  }

  if (lower.startsWith("move:")) {
    const name = token.slice("move:".length).trim();
    if (name) hints.moveProjectName = name;
    return;
  }

  if (lower.startsWith("remind:")) {
    const raw = token.slice("remind:".length).trim();
    const minutes = parseReminderMinutes(raw);
    if (minutes != null) hints.reminderMinutes = minutes;
    return;
  }

  if (lower === "remind") {
    hints.reminderMinutes = 60;
    return;
  }

  const priorityMatch = lower.match(/^p([1-4])$/);
  if (priorityMatch) {
    hints.priority = Number.parseInt(priorityMatch[1]!, 10);
    return;
  }

  if (lower.startsWith("label:")) {
    const name = token.slice("label:".length).trim();
    if (name) {
      hints.labelNames = [...(hints.labelNames ?? []), name];
    }
  }
}

/** Strip leading slash tokens like /today /p1 /inbox from composer input. */
export function parseSlashPrefixes(input: string): {
  remainder: string;
  hints: SlashHints;
} {
  let text = input.trim();
  const hints: SlashHints = {};

  while (text.startsWith("/")) {
    const match = text.match(TOKEN);
    if (!match) break;
    applyToken(match[1]!, hints);
    text = text.slice(match[0].length).trimStart();
  }

  return { remainder: text, hints };
}

export function mergeSlashHints(
  parsed: ParsedTaskPreview,
  hints: SlashHints,
): ParsedTaskPreview {
  const labelNames = [
    ...new Set([...(hints.labelNames ?? []), ...parsed.labelNames]),
  ];

  return {
    ...parsed,
    title: parsed.title,
    priority: hints.priority ?? parsed.priority,
    dueDate: hints.dueDate !== undefined ? hints.dueDate : parsed.dueDate,
    dueHasTime: hints.dueHasTime ?? parsed.dueHasTime,
    projectId: hints.forceInbox ? null : parsed.projectId,
    projectName: hints.forceInbox
      ? null
      : hints.moveProjectName !== undefined
        ? hints.moveProjectName
        : parsed.projectName,
    labelNames,
  };
}

export const SLASH_COMMAND_HINTS = [
  "/today — due today",
  "/tomorrow — due tomorrow",
  "/next-week — due in 7 days",
  "/p1 … /p4 — priority",
  "/inbox — no project",
  "/label:name — add label",
  "/remind — reminder in 1 hour",
  "/remind:30m — custom reminder",
  "/move:Project — set project",
] as const;
