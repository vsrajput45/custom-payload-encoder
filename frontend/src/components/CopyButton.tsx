import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';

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
    <span className="inline-flex items-center">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={ariaLabel}
        data-copied={status === 'copied' ? '' : undefined}
        data-failed={status === 'failed' ? '' : undefined}
        className={`inline-flex h-8 min-w-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-2.5 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70 ${className}`}
      >
        {status === 'copied' ? (
          <Check className="h-3.5 w-3.5 text-[#3FB950]" aria-hidden="true" />
        ) : status === 'failed' ? (
          <AlertCircle className="h-3.5 w-3.5 text-[#F85149]" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
        )}
        <span>{status === 'copied' ? 'Copied' : status === 'failed' ? 'Failed' : label}</span>
      </button>
      <span role="status" className="visually-hidden">
        {status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : ''}
      </span>
    </span>
  );
}
