import { useEffect, useRef } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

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

const STYLES: Record<ToastType, { border: string; iconColor: string; Icon: typeof CheckCircle2 }> = {
  success: {
    border: 'border-[#18C98B]/40 bg-[#101827]/95',
    iconColor: 'text-[#18C98B]',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-[#FF5263]/45 bg-[#101827]/95',
    iconColor: 'text-[#FF5263]',
    Icon: XCircle,
  },
  warning: {
    border: 'border-[#FFB547]/45 bg-[#101827]/95',
    iconColor: 'text-[#FFB547]',
    Icon: AlertTriangle,
  },
  info: {
    border: 'border-[#00C8FF]/40 bg-[#101827]/95',
    iconColor: 'text-[#00C8FF]',
    Icon: Info,
  },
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
      }, 4500);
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
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const { border, iconColor, Icon } = STYLES[toast.type];
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                transition={{ duration: 0.18 }}
                onMouseEnter={() => pausedIds.current.add(toast.id)}
                onMouseLeave={() => pausedIds.current.delete(toast.id)}
                onFocus={() => pausedIds.current.add(toast.id)}
                onBlur={() => pausedIds.current.delete(toast.id)}
                className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-xl ${border}`}
              >
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#EAF2FF]">{toast.title}</p>
                  {toast.message && (
                    <p className="mt-0.5 text-xs leading-relaxed text-[#8293AA]">{toast.message}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDismiss(toast.id)}
                  aria-label={`Dismiss notification: ${toast.title}`}
                  className="inline-flex min-h-6 min-w-6 items-center justify-center rounded-md text-[#8293AA] transition hover:bg-white/10 hover:text-[#EAF2FF]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </>
  );
}
