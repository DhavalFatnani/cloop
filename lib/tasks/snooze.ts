const SNOOZE_KEY = "cloop-snoozed-until";

type SnoozeMap = Record<string, string>;

function readSnoozeMap(): SnoozeMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SNOOZE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SnoozeMap;
  } catch {
    return {};
  }
}

function writeSnoozeMap(map: SnoozeMap) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SNOOZE_KEY, JSON.stringify(map));
}

export function markTaskSnoozed(taskId: string, until: Date) {
  const map = readSnoozeMap();
  map[taskId] = until.toISOString();
  writeSnoozeMap(map);
}

export function clearTaskSnooze(taskId: string) {
  const map = readSnoozeMap();
  delete map[taskId];
  writeSnoozeMap(map);
}

export function isTaskSnoozed(
  taskId: string,
  now = new Date(),
): boolean {
  const until = readSnoozeMap()[taskId];
  if (!until) return false;
  return new Date(until).getTime() > now.getTime();
}
