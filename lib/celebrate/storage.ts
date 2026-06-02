import type { MilestoneKind } from "@/lib/celebrate/types";

const STORAGE_KEY = "cloop:celebrate";
const ANY_COMPLETION_KEY = "cloop:has-completed-task";

type CelebrateStorage = {
  firstCompletionCelebrated: boolean;
  streak: { count: number; lastDate: string | null };
  celebratedToday: Record<string, string>;
  lastCelebrationAt: number;
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readStorage(): CelebrateStorage {
  if (typeof window === "undefined") {
    return {
      firstCompletionCelebrated: false,
      streak: { count: 0, lastDate: null },
      celebratedToday: {},
      lastCelebrationAt: 0,
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultStorage();
    const parsed = JSON.parse(raw) as CelebrateStorage;
    if (parsed.celebratedToday && Object.values(parsed.celebratedToday)[0] !== todayKey()) {
      parsed.celebratedToday = {};
    }
    return { ...defaultStorage(), ...parsed, celebratedToday: parsed.celebratedToday ?? {} };
  } catch {
    return defaultStorage();
  }
}

function defaultStorage(): CelebrateStorage {
  return {
    firstCompletionCelebrated: false,
    streak: { count: 0, lastDate: null },
    celebratedToday: {},
    lastCelebrationAt: 0,
  };
}

function writeStorage(next: CelebrateStorage) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export function hasCompletedAnyTask(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(ANY_COMPLETION_KEY) === "1";
}

export function markCompletedAnyTask() {
  if (typeof window === "undefined") return;
  localStorage.setItem(ANY_COMPLETION_KEY, "1");
}

export function hasCelebratedFirstCompletion(): boolean {
  return readStorage().firstCompletionCelebrated;
}

export function markFirstCompletionCelebrated() {
  const storage = readStorage();
  storage.firstCompletionCelebrated = true;
  writeStorage(storage);
}

export function recordCompletionDay(dateKey = todayKey()): number {
  const storage = readStorage();
  const { streak } = storage;

  if (streak.lastDate === dateKey) {
    return streak.count;
  }

  const yesterday = new Date(dateKey);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  if (streak.lastDate === yesterdayKey) {
    streak.count += 1;
  } else {
    streak.count = 1;
  }
  streak.lastDate = dateKey;
  writeStorage(storage);
  return streak.count;
}

export function hasCelebratedToday(dedupeKey: string): boolean {
  const storage = readStorage();
  return storage.celebratedToday[dedupeKey] === todayKey();
}

export function markCelebratedToday(dedupeKey: string) {
  const storage = readStorage();
  storage.celebratedToday[dedupeKey] = todayKey();
  storage.lastCelebrationAt = Date.now();
  writeStorage(storage);
}

export function getLastCelebrationAt(): number {
  return readStorage().lastCelebrationAt;
}

export function markMilestoneCelebrated(kind: MilestoneKind, dedupeKey: string) {
  if (kind === "first-completion") {
    markFirstCompletionCelebrated();
  }
  markCelebratedToday(dedupeKey);
}
