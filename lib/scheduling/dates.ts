/** Calendar date key (YYYY-MM-DD) in the user's local timezone. */
export function calendarDateKey(
  date: Date | string,
  tzOffsetMinutes: number,
): string {
  const value = typeof date === "string" ? new Date(date) : date;
  const localMs = value.getTime() - tzOffsetMinutes * 60 * 1000;
  return new Date(localMs).toISOString().slice(0, 10);
}

export function addCalendarDays(dateKey: string, days: number): string {
  const base = new Date(`${dateKey}T12:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function formatDayHeading(
  dateKey: string,
  tzOffsetMinutes: number,
  asOf?: string,
): string {
  const date = new Date(`${dateKey}T12:00:00.000Z`);
  const todayKey = asOf ?? calendarDateKey(new Date(), tzOffsetMinutes);
  const tomorrowKey = addCalendarDays(todayKey, 1);

  if (dateKey === todayKey) return "Today";
  if (dateKey === tomorrowKey) return "Tomorrow";

  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export function dueDateForDay(
  dateKey: string,
  existing: Date | null,
  dueHasTime: boolean,
  tzOffsetMinutes: number,
): string {
  if (dueHasTime && existing) {
    const existingKey = calendarDateKey(existing, tzOffsetMinutes);
    if (existingKey === dateKey) {
      return existing.toISOString();
    }
    const hours = existing.getHours();
    const minutes = existing.getMinutes();
    const local = new Date(`${dateKey}T12:00:00.000Z`);
    local.setUTCHours(hours, minutes, 0, 0);
    return new Date(local.getTime() + tzOffsetMinutes * 60 * 1000).toISOString();
  }

  const noonUtc = new Date(`${dateKey}T12:00:00.000Z`);
  return new Date(noonUtc.getTime() + tzOffsetMinutes * 60 * 1000).toISOString();
}

/** Local calendar date key from a Date object (no timezone offset math). */
export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Sunday-start week containing anchorDateKey (YYYY-MM-DD, local). */
export function weekDateKeys(anchorDateKey: string): string[] {
  const [year, month, day] = anchorDateKey.split("-").map(Number);
  const anchor = new Date(year, month - 1, day);
  const startOffset = anchor.getDay();
  return Array.from({ length: 7 }, (_, index) => {
    const cell = new Date(year, month - 1, day - startOffset + index);
    return localDateKey(cell);
  });
}

/** Month grid (42 cells, Sunday-start) for YYYY-MM. */
export function monthGridKeys(monthKey: string): {
  dateKey: string;
  inMonth: boolean;
}[] {
  const [year, month] = monthKey.split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells: { dateKey: string; inMonth: boolean }[] = [];

  for (let index = startPad - 1; index >= 0; index -= 1) {
    const cell = new Date(year, month - 1, -index);
    cells.push({ dateKey: localDateKey(cell), inMonth: false });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      dateKey: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      inMonth: true,
    });
  }

  while (cells.length < 42) {
    const lastKey = cells[cells.length - 1]?.dateKey ?? localDateKey(first);
    cells.push({
      dateKey: addCalendarDays(lastKey, 1),
      inMonth: false,
    });
  }

  return cells;
}
