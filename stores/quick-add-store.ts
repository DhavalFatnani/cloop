import { create } from "zustand";

type QuickAddStore = {
  open: boolean;
  setOpen: (open: boolean) => void;
  show: () => void;
  hide: () => void;
  toggle: () => void;
};

export const useQuickAddStore = create<QuickAddStore>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
  toggle: () => set((state) => ({ open: !state.open })),
}));

/** Open the Quick Add dialog from anywhere (header button, command palette). */
export function openQuickAdd() {
  useQuickAddStore.getState().show();
}
