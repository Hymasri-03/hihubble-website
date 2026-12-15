import { create } from 'zustand';

const toastTimers = new Map();

export const useToastStore = create((set) => ({
  toasts: [],
  showToast: (title, variant = 'info', description, options = {}) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const duration = typeof options.duration === 'number' ? options.duration : 4000;

    set((state) => ({
      toasts: [
        ...state.toasts.slice(-2),
        {
          id,
          title,
          variant,
          description,
          actionLabel: options.actionLabel,
          onAction: options.onAction,
        },
      ],
    }));

    if (duration > 0) {
      const timerId = window.setTimeout(() => {
        toastTimers.delete(id);
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, duration);
      toastTimers.set(id, timerId);
    }

    return id;
  },
  dismissToast: (id) => {
    const timerId = toastTimers.get(id);
    if (timerId) {
      window.clearTimeout(timerId);
      toastTimers.delete(id);
    }
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
  clearToasts: () => {
    toastTimers.forEach((timerId) => window.clearTimeout(timerId));
    toastTimers.clear();
    set({ toasts: [] });
  },
}));
