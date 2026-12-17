/**
 * App-wide toast queue (docs/05: bottom, 2.6 s, 4 s with an action). One toast shows at a
 * time; the next waits. Client state, so Zustand (CLAUDE.md rule 2).
 */
import { create } from 'zustand';

export type ToastMessage = {
  message: string;
  action?: { label: string; onPress: () => void };
};

type ToastState = {
  queue: (ToastMessage & { id: number })[];
  show(toast: ToastMessage): void;
  dismiss(id: number): void;
};

let nextId = 1;

export const useToastStore = create<ToastState>()((set) => ({
  queue: [],
  show: (toast) => set((s) => ({ queue: [...s.queue, { ...toast, id: nextId++ }] })),
  dismiss: (id) => set((s) => ({ queue: s.queue.filter((t) => t.id !== id) })),
}));

/** Shows a toast from anywhere, e.g. after a mutation or sign-in. */
export const showToast = (toast: ToastMessage) => useToastStore.getState().show(toast);
