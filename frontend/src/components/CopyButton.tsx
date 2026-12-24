import { useEffect, useRef, useState } from 'react';
import { Check, Copy, AlertCircle } from 'lucide-react';

interface CopyButtonProps {
  text: string;
  label?: string;
  ariaLabel: string;
  className?: string;
  onCopySuccess?: () => void;
}

export function CopyButton({
  text,
  label = 'Copy',
  ariaLabel,
  className = '',
  onCopySuccess,
}: CopyButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    if (!text) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      onCopySuccess?.();
    } catch {
      setStatus('failed');
    }
    timerRef.current = setTimeout(() => setStatus('idle'), 2000);
  };

  return (
    <span className="relative inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={ariaLabel}
        data-copied={status === 'copied' ? '' : undefined}
        data-failed={status === 'failed' ? '' : undefined}
        className={`inline-flex min-h-7 min-w-7 items-center gap-1.5 rounded-lg border border-white/15 bg-[#101827]/85 px-2.5 py-1 text-xs font-medium text-[#EAF2FF] transition hover:border-[#00C8FF]/45 hover:text-[#00C8FF] ${className}`}
      >
        {status === 'copied' ? (
          <Check className="h-3.5 w-3.5 text-[#18C98B]" aria-hidden="true" />
        ) : status === 'failed' ? (
          <AlertCircle className="h-3.5 w-3.5 text-[#FF5263]" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {label && <span>{status === 'copied' ? 'Copied' : status === 'failed' ? 'Failed' : label}</span>}
      </button>
      <span role="status" className="visually-hidden">
        {status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : ''}
      </span>
    </span>
  );
}
