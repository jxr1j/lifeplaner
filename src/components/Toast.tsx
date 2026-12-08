import { useEffect, useState } from 'react';

interface ToastData {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

let current: ToastData | null = null;
const listeners = new Set<(t: ToastData | null) => void>();
let seq = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Short message at the bottom, optionally with an action like "Rückgängig". */
export function showToast(text: string, action?: ToastData['action'], ms = 4000): void {
  current = { id: ++seq, text, action };
  listeners.forEach((l) => l(current));
  clearTimeout(timer);
  timer = setTimeout(hideToast, ms);
}

export function hideToast(): void {
  current = null;
  listeners.forEach((l) => l(null));
}

export function Toaster() {
  const [toast, setToast] = useState<ToastData | null>(current);
  useEffect(() => {
    listeners.add(setToast);
    return () => void listeners.delete(setToast);
  }, []);
  if (!toast) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-800 py-2 pr-2 pl-4 shadow-xl shadow-black/50"
    >
      <p className="min-h-11 flex-1 content-center text-sm">{toast.text}</p>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action?.run();
            hideToast();
          }}
          className="min-h-11 rounded-xl px-3 text-sm font-semibold text-indigo-300 active:bg-zinc-700"
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}
