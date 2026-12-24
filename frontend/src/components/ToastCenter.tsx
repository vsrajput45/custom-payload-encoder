import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastCenterProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  suppressAnnouncements?: boolean;
}

const DOT_COLOR: Record<ToastType, string> = {
  success: 'bg-[#3FB950]',
  error: 'bg-[#F85149]',
  warning: 'bg-[#D29922]',
  info: 'bg-[#2F81F7]',
};

export function ToastCenter({ toasts, onDismiss, suppressAnnouncements = false }: ToastCenterProps) {
  const pausedIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    for (const t of toasts) {
      if (pausedIds.current.has(t.id)) continue;
      const timer = setTimeout(() => {
        if (!pausedIds.current.has(t.id)) {
          onDismiss(t.id);
        }
      }, 3500);
      timers.push(timer);
    }
    return () => timers.forEach(clearTimeout);
  }, [toasts, onDismiss]);

  const latestToast = toasts[toasts.length - 1];

  return (
    <>
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {!suppressAnnouncements && latestToast
          ? `${latestToast.title}${latestToast.message ? `: ${latestToast.message}` : ''}`
          : ''}
      </div>

      <div
        role="region"
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-xs flex-col gap-2 px-3 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            onMouseEnter={() => pausedIds.current.add(toast.id)}
            onMouseLeave={() => pausedIds.current.delete(toast.id)}
            onFocus={() => pausedIds.current.add(toast.id)}
            onBlur={() => pausedIds.current.delete(toast.id)}
            className="pointer-events-auto flex items-start gap-2.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-3 py-2 text-[13px]"
          >
            <span
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT_COLOR[toast.type]}`}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[#E6EDF3]">{toast.title}</p>
              {toast.message && (
                <p className="mt-0.5 text-[12px] text-[#8B949E]">{toast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={`Dismiss notification: ${toast.title}`}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] text-[#8B949E] hover:bg-[#21262D] hover:text-[#E6EDF3]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
