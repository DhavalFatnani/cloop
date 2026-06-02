import { create } from "zustand";
import {
  buildSessionRecord,
  saveFocusSession,
} from "@/lib/focus/session-history";
import type {
  FocusEntryMode,
  FocusPhase,
  FocusSessionRecord,
  PlannedTask,
} from "@/lib/focus/types";

type FocusModeState = {
  isOpen: boolean;
  phase: FocusPhase;
  entryMode: FocusEntryMode;
  sessionId: string | null;
  startedAt: number | null;
  plannedTasks: PlannedTask[];
  activeTaskIndex: number;
  lastSession: FocusSessionRecord | null;

  openFocusSetup: () => void;
  openFocusFromTask: (taskId: string, title: string) => void;
  togglePlannedTask: (task: { id: string; title: string }) => void;
  selectPlannedTasks: (tasks: { id: string; title: string }[]) => void;
  clearPlannedTasks: () => void;
  beginSession: () => void;
  setActiveTaskIndex: (index: number) => void;
  markTaskStatus: (taskId: string, status: PlannedTask["status"]) => void;
  advanceAfterTask: (taskId: string, status: "completed" | "skipped") => void;
  endSession: () => void;
  closeFocus: () => void;
};

function createSessionId() {
  return crypto.randomUUID();
}

function firstPendingIndex(tasks: PlannedTask[]) {
  return tasks.findIndex((task) => task.status === "pending");
}

export const useFocusModeStore = create<FocusModeState>((set, get) => ({
  isOpen: false,
  phase: "setup",
  entryMode: "session",
  sessionId: null,
  startedAt: null,
  plannedTasks: [],
  activeTaskIndex: 0,
  lastSession: null,

  openFocusSetup: () =>
    set({
      isOpen: true,
      phase: "setup",
      entryMode: "session",
      sessionId: createSessionId(),
      startedAt: null,
      plannedTasks: [],
      activeTaskIndex: 0,
      lastSession: null,
    }),

  openFocusFromTask: (taskId, title) =>
    set({
      isOpen: true,
      phase: "active",
      entryMode: "single",
      sessionId: createSessionId(),
      startedAt: Date.now(),
      plannedTasks: [{ id: taskId, title, status: "pending" }],
      activeTaskIndex: 0,
      lastSession: null,
    }),

  togglePlannedTask: (task) =>
    set((state) => {
      const exists = state.plannedTasks.some((item) => item.id === task.id);
      if (exists) {
        return {
          plannedTasks: state.plannedTasks.filter((item) => item.id !== task.id),
        };
      }
      return {
        plannedTasks: [
          ...state.plannedTasks,
          { id: task.id, title: task.title, status: "pending" },
        ],
      };
    }),

  selectPlannedTasks: (tasks) =>
    set({
      plannedTasks: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        status: "pending" as const,
      })),
    }),

  clearPlannedTasks: () => set({ plannedTasks: [] }),

  beginSession: () => {
    const { plannedTasks } = get();
    if (plannedTasks.length === 0) return;
    set({
      phase: "active",
      startedAt: Date.now(),
      activeTaskIndex: 0,
    });
  },

  setActiveTaskIndex: (index) => set({ activeTaskIndex: index }),

  markTaskStatus: (taskId, status) =>
    set((state) => ({
      plannedTasks: state.plannedTasks.map((task) =>
        task.id === taskId ? { ...task, status } : task,
      ),
    })),

  advanceAfterTask: (taskId, status) =>
    set((state) => {
      const plannedTasks = state.plannedTasks.map((task) =>
        task.id === taskId ? { ...task, status } : task,
      );
      const nextIndex = firstPendingIndex(plannedTasks);
      return {
        plannedTasks,
        activeTaskIndex: nextIndex >= 0 ? nextIndex : state.activeTaskIndex,
      };
    }),

  endSession: () => {
    const state = get();
    if (!state.sessionId || !state.startedAt) {
      set({ phase: "summary", isOpen: true });
      return;
    }

    const endedAt = Date.now();
    const record = buildSessionRecord({
      id: state.sessionId,
      startedAt: state.startedAt,
      endedAt,
      entryMode: state.entryMode,
      plannedTasks: state.plannedTasks,
    });
    saveFocusSession(record);
    set({
      phase: "summary",
      lastSession: record,
    });
  },

  closeFocus: () =>
    set({
      isOpen: false,
      phase: "setup",
      entryMode: "session",
      sessionId: null,
      startedAt: null,
      plannedTasks: [],
      activeTaskIndex: 0,
      lastSession: null,
    }),
}));

export function openFocusSetup() {
  useFocusModeStore.getState().openFocusSetup();
}

export function openFocusFromTask(taskId: string, title: string) {
  useFocusModeStore.getState().openFocusFromTask(taskId, title);
}

/** @deprecated Use openFocusFromTask */
export function openFocusMode(taskId: string) {
  openFocusFromTask(taskId, "");
}

export function selectFocusPlannedIds() {
  return useFocusModeStore.getState().plannedTasks.map((task) => task.id);
}

export function getFocusSessionProgress(tasks: PlannedTask[]) {
  const completed = tasks.filter((task) => task.status === "completed").length;
  const skipped = tasks.filter((task) => task.status === "skipped").length;
  const pending = tasks.filter((task) => task.status === "pending").length;
  const total = tasks.length;
  const rate = total > 0 ? completed / total : 0;
  return { completed, skipped, pending, total, rate };
}
