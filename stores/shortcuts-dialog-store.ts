import { create } from "zustand";

type ShortcutsDialogStore = {
  open: boolean;
  show: () => void;
  hide: () => void;
  toggle: () => void;
};

export const useShortcutsDialogStore = create<ShortcutsDialogStore>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
  toggle: () => set((state) => ({ open: !state.open })),
}));

export function openKeyboardShortcutsDialog() {
  useShortcutsDialogStore.getState().show();
}
