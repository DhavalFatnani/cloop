import { create } from "zustand";

type AssistantState = {
  open: boolean;
  pendingPrompt: string | null;
  openAssistant: () => void;
  openAssistantWithPrompt: (prompt: string) => void;
  consumePendingPrompt: () => string | null;
  closeAssistant: () => void;
  toggleAssistant: () => void;
};

export const useAssistantStore = create<AssistantState>((set, get) => ({
  open: false,
  pendingPrompt: null,
  openAssistant: () => set({ open: true }),
  openAssistantWithPrompt: (prompt) =>
    set({ open: true, pendingPrompt: prompt.trim() }),
  consumePendingPrompt: () => {
    const prompt = get().pendingPrompt;
    if (prompt) set({ pendingPrompt: null });
    return prompt;
  },
  closeAssistant: () => set({ open: false, pendingPrompt: null }),
  toggleAssistant: () => set((state) => ({ open: !state.open })),
}));
