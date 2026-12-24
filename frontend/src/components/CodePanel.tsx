import { Download, Terminal } from 'lucide-react';
import { CopyButton } from './CopyButton';

interface CodePanelProps {
  title: string;
  code: string;
  badge?: string;
  downloadName?: string;
  showCursor?: boolean;
  highlightTokens?: boolean;
  maxHeightClass?: string;
  onCopySuccess?: () => void;
}

function renderHighlightedLine(line: string, enabled: boolean) {
  if (!enabled) return line;
  const tokenRegex = /(\[DISPLAY-STREAM\]::|\\x[0-9a-fA-F]{2}|\\u[0-9a-fA-F]{4}|LAB_TEST_MARKER|RESEARCH_BEACON_SAMPLE|EICAR_HARMLESS_SIM_TOKEN|ACAD_PATTERN_ALPHA|CONFIG_SECRET_PLACEHOLDER|TELEMETRY_LAB_STRING)/g;
  const parts = line.split(tokenRegex);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part === '[DISPLAY-STREAM]::') {
      return (
        <span key={idx} className="text-[#8B5CF6] font-semibold">
          {part}
        </span>
      );
    }
    if (part.startsWith('\\x') || part.startsWith('\\u')) {
      return (
        <span key={idx} className="text-[#00C8FF]">
          {part}
        </span>
      );
    }
    if (
      part === 'LAB_TEST_MARKER' ||
      part === 'RESEARCH_BEACON_SAMPLE' ||
      part === 'EICAR_HARMLESS_SIM_TOKEN' ||
      part === 'ACAD_PATTERN_ALPHA' ||
      part === 'CONFIG_SECRET_PLACEHOLDER' ||
      part === 'TELEMETRY_LAB_STRING'
    ) {
      return (
        <span key={idx} className="rounded bg-[#FFB547]/15 px-1 text-[#FFB547]">
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function CodePanel({
  title,
  code,
  badge,
  downloadName,
  showCursor = false,
  highlightTokens = true,
  maxHeightClass = 'max-h-64',
  onCopySuccess,
}: CodePanelProps) {
  const lines = (code || '').split('\n');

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
    <div className="overflow-hidden rounded-xl border border-[#8293AA]/20 bg-[#080D18]/90">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#101827]/80 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-[#00C8FF]" aria-hidden="true" />
          <span className="font-mono text-xs font-medium text-[#EAF2FF]">{title}</span>
          {badge && (
            <span className="rounded border border-[#00C8FF]/30 bg-[#00C8FF]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#00C8FF]">
              {badge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {downloadName && code && (
            <button
              type="button"
              onClick={handleDownload}
              aria-label={`Download ${title}`}
              className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-white/15 bg-[#101827]/85 px-2.5 py-1 text-xs font-medium text-[#EAF2FF] transition hover:border-[#3978FF]/50 hover:text-[#00C8FF]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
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
        className={`overflow-auto p-3.5 font-mono text-xs leading-relaxed text-[#EAF2FF] ${maxHeightClass}`}
      >
        {!code ? (
          <div className="text-[#8293AA]">
            Awaiting transformation output...
            {showCursor && <span className="terminal-cursor" aria-hidden="true" />}
          </div>
        ) : (
          <div className="space-y-0.5">
            {lines.map((line, i) => (
              <div key={i} className="flex gap-3">
                <span className="w-7 shrink-0 select-none text-right text-[#8293AA]/50">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 break-all whitespace-pre-wrap">
                  {renderHighlightedLine(line, highlightTokens)}
                  {showCursor && i === lines.length - 1 && (
                    <span className="terminal-cursor" aria-hidden="true" />
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
