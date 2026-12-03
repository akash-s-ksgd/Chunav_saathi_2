import { create } from 'zustand';

interface AssistantState {
  open: boolean;
  openAssistant: () => void;
  closeAssistant: () => void;
}

/**
 * Global open/close state for the Saathi AI assistant view.
 * Any component (nav, cards, footer) can call `useAssistant()` and
 * flip the assistant full-screen view open.
 */
export const useAssistant = create<AssistantState>((set) => ({
  open: false,
  openAssistant: () => set({ open: true }),
  closeAssistant: () => set({ open: false }),
}));
