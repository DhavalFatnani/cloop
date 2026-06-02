import { create } from "zustand";

type TaskDetailState = {
  taskId: string | null;
  openTask: (taskId: string) => void;
  closeTask: () => void;
};

export const useTaskDetailStore = create<TaskDetailState>((set) => ({
  taskId: null,
  openTask: (taskId) => set({ taskId }),
  closeTask: () => set({ taskId: null }),
}));
