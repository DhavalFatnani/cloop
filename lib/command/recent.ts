const STORAGE_KEY = "cloop:command-recent";
const MAX_RECENT = 8;

export type RecentTaskEntry = {
  type: "task";
  id: string;
  title: string;
  viewedAt: number;
};

export type RecentRouteEntry = {
  type: "route";
  href: string;
  label: string;
  viewedAt: number;
};

export type RecentEntry = RecentTaskEntry | RecentRouteEntry;

function readAll(): RecentEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(entries: RecentEntry[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_RECENT)));
  } catch {
    // ignore
  }
}

export function getRecentEntries(): RecentEntry[] {
  return readAll().sort((a, b) => b.viewedAt - a.viewedAt);
}

export function recordRecentTask(task: { id: string; title: string }) {
  const next: RecentTaskEntry = {
    type: "task",
    id: task.id,
    title: task.title,
    viewedAt: Date.now(),
  };
  const filtered = readAll().filter(
    (entry) => !(entry.type === "task" && entry.id === task.id),
  );
  writeAll([next, ...filtered]);
}

export function recordRecentRoute(href: string, label: string) {
  const next: RecentRouteEntry = {
    type: "route",
    href,
    label,
    viewedAt: Date.now(),
  };
  const filtered = readAll().filter(
    (entry) => !(entry.type === "route" && entry.href === href),
  );
  writeAll([next, ...filtered]);
}
