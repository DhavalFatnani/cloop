import { RRule } from "rrule";

export const RECURRENCE_PRESETS = [
  { id: "none", label: "Does not repeat", rrule: null },
  { id: "daily", label: "Every day", rrule: "FREQ=DAILY" },
  { id: "weekdays", label: "Every weekday", rrule: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" },
  { id: "weekly", label: "Every week", rrule: "FREQ=WEEKLY" },
  { id: "biweekly", label: "Every 2 weeks", rrule: "FREQ=WEEKLY;INTERVAL=2" },
  { id: "monthly", label: "Every month", rrule: "FREQ=MONTHLY" },
] as const;

export function isValidRecurrenceRule(rule: string | null | undefined): boolean {
  if (!rule?.trim()) return false;
  try {
    RRule.fromString(rule.trim());
    return true;
  } catch {
    return false;
  }
}

export function presetForRule(rule: string | null | undefined): string {
  if (!rule?.trim()) return "none";
  const normalized = rule.trim().toUpperCase();
  const match = RECURRENCE_PRESETS.find(
    (preset) => preset.rrule?.toUpperCase() === normalized,
  );
  return match?.id ?? "custom";
}

export function getNextDueDate(
  recurrenceRule: string,
  currentDue: Date | null,
  dueHasTime: boolean,
): Date | null {
  try {
    const options = RRule.parseString(recurrenceRule);
    const dtstart = currentDue ?? new Date();
    if (!options.dtstart) {
      options.dtstart = dtstart;
    }
    const rule = new RRule(options);
    const next = rule.after(dtstart, false);
    if (!next) return null;

    if (!dueHasTime && currentDue) {
      next.setHours(
        currentDue.getHours(),
        currentDue.getMinutes(),
        currentDue.getSeconds(),
        currentDue.getMilliseconds(),
      );
    }

    return next;
  } catch {
    return null;
  }
}
