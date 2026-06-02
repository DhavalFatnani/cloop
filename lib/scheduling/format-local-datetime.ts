/**
 * Local-time formatting for `<input type="date|datetime-local">`. These inputs
 * speak LOCAL time, so converting a stored Date via `toISOString()` (UTC) shifts
 * the day/time for any user not on UTC. These helpers keep display and save in
 * the user's local timezone.
 */

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Date -> "YYYY-MM-DD" in local time (for `<input type="date">`). */
export function toLocalDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Date -> "YYYY-MM-DDTHH:mm" in local time (for `<input type="datetime-local">`). */
export function toLocalDateTimeInputValue(date: Date): string {
  return `${toLocalDateInputValue(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "YYYY-MM-DDTHH:mm" (local) -> ISO string. */
export function fromLocalDateTimeInputValue(value: string): string {
  return new Date(value).toISOString();
}

/** "YYYY-MM-DD" (local) -> ISO string, anchored at local noon to avoid day-shift. */
export function fromLocalDateInputValue(value: string): string {
  return new Date(`${value}T12:00:00`).toISOString();
}
