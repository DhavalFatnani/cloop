import { create } from "zustand";

export type UndoEntry = {
  id: string;
  label: string;
  undo: () => Promise<void>;
};

type UndoState = {
  stack: UndoEntry[];
  push: (entry: Omit<UndoEntry, "id">) => string;
  undo: (id?: string) => Promise<boolean>;
  clear: () => void;
};

const MAX_STACK = 20;

export const useUndoStore = create<UndoState>((set, get) => ({
  stack: [],

  push(entry) {
    const id = crypto.randomUUID();
    set((state) => ({
      stack: [{ id, ...entry }, ...state.stack].slice(0, MAX_STACK),
    }));
    return id;
  },

  async undo(id) {
    const state = get();
    const index = id
      ? state.stack.findIndex((entry) => entry.id === id)
      : 0;
    if (index < 0) return false;

    const entry = state.stack[index];
    try {
      await entry.undo();
      set((current) => ({
        stack: current.stack.filter((item) => item.id !== entry.id),
      }));
      return true;
    } catch {
      return false;
    }
  },

  clear() {
    set({ stack: [] });
  },
}));
