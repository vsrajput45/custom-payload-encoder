import { Download } from 'lucide-react';
import { CopyButton } from './CopyButton';

interface CodePanelProps {
  title: string;
  code: string;
  badge?: string;
  downloadName?: string;
  maxHeightClass?: string;
  onCopySuccess?: () => void;
}

export function CodePanel({
  title,
  code,
  badge,
  downloadName,
  maxHeightClass = 'max-h-60',
  onCopySuccess,
}: CodePanelProps) {
  const lines = (code || '').split('\n');
  const charCount = code.length;
  const byteCount = new TextEncoder().encode(code).length;

  const handleDownload = () => {
    if (!code || !downloadName) return;
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="overflow-hidden rounded-[6px] border border-[#30363D] bg-[#010409]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] bg-[#161B22] px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-medium text-[#E6EDF3]">{title}</span>
          {badge && (
            <span className="rounded-[4px] border border-[#30363D] bg-[#0D1117] px-1.5 py-0.5 font-mono text-[11px] text-[#8B949E]">
              {badge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[#8B949E]">
            {charCount} chars · {byteCount} B
          </span>
          {downloadName && code && (
            <button
              type="button"
              onClick={handleDownload}
              aria-label={`Download ${title}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-2.5 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
            >
              <Download className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
              <span>Save .txt</span>
            </button>
          )}
          <CopyButton
            text={code}
            ariaLabel={`Copy ${title}`}
            onCopySuccess={onCopySuccess}
          />
        </div>
      </div>

      <div
        tabIndex={0}
        className={`overflow-auto p-3 font-mono text-[13px] leading-relaxed text-[#E6EDF3] ${maxHeightClass}`}
      >
        {!code ? (
          <div className="text-[#8B949E]">No output yet.</div>
        ) : (
          <div className="space-y-0.5">
            {lines.map((line, i) => (
              <div key={i} className="flex gap-3">
                <span className="w-6 shrink-0 select-none text-right text-[#8B949E]/50">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 break-all whitespace-pre-wrap">{line}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
