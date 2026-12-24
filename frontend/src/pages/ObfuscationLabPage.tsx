import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  History,
  RotateCcw,
  Save,
  ShieldAlert,
  Shuffle,
} from 'lucide-react';
import { CodePanel } from '../components/CodePanel';
import { StatusBadge } from '../components/StatusBadge';
import { labApi } from '../services/api';
import type { NavSection, ObfuscateResponse, ObfuscationTechnique } from '../types/lab';

interface ObfuscationLabPageProps {
  sampleText: string;
  sampleName: string;
  onResultReady: (res: {
    originalText: string;
    transformedText: string;
    technique: string;
    category: 'obfuscation';
    processingMs: number;
    reversibilityVerified: boolean;
  }) => void;
  onExperimentSaved: () => void;
  onNavigate: (section: NavSection) => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
}

const TECHNIQUES: Array<{
  id: ObfuscationTechnique;
  title: string;
  desc: string;
  badge: string;
}> = [
  {
    id: 'char_split',
    title: 'Character Splitting & Concatenation',
    desc: 'Splits text into display-only quoted character tokens joined with concatenation markers.',
    badge: 'TOKEN SPLIT',
  },
  {
    id: 'random_separator',
    title: 'Random Separator Insertion',
    desc: 'Inserts non-executable visual separators (· ‧ ∘ •) into a display-only stream format.',
    badge: 'DISPLAY-ONLY',
  },
  {
    id: 'escape_sequence',
    title: 'Escape-Sequence Representation',
    desc: 'Converts characters into explicit \\xHH and \\uHHHH escape sequences without execution.',
    badge: 'HEX / UNICODE',
  },
  {
    id: 'char_substitution',
    title: 'Reversible Character Substitution',
    desc: 'Applies a bijective printable-ASCII substitution map with deterministic reversal.',
    badge: 'BIJECTIVE MAP',
  },
];

export function ObfuscationLabPage({
  sampleText,
  sampleName,
  onResultReady,
  onExperimentSaved,
  onNavigate,
  onNotify,
}: ObfuscationLabPageProps) {
  const [technique, setTechnique] = useState<ObfuscationTechnique>('char_split');
  const [result, setResult] = useState<ObfuscateResponse | null>(null);
  const [reversedText, setReversedText] = useState<string | null>(null);
  const [history, setHistory] = useState<ObfuscateResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const runTransform = async () => {
    if (!sampleText.trim()) {
      onNotify('warning', 'Empty Input', 'Enter or select a harmless sample first.');
      return;
    }
    setLoading(true);
    setReversedText(null);
    try {
      const res = await labApi.obfuscate(sampleText, technique, 'obfuscate');
      setResult(res);
      setHistory((prev) => [res, ...prev].slice(0, 6));
      onResultReady({
        originalText: sampleText,
        transformedText: res.output_text,
        technique: res.technique_label,
        category: 'obfuscation',
        processingMs: res.processing_ms,
        reversibilityVerified: res.reversibility_verified,
      });
      onNotify('success', 'Obfuscation Applied', `${res.technique_label} completed.`);
    } catch (err) {
      onNotify('error', 'Obfuscation Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const runReverse = async () => {
    if (!result) return;
    setLoading(true);
    try {
      const rev = await labApi.obfuscate(result.output_text, result.technique, 'reverse');
      setReversedText(rev.output_text);
      onNotify(
        'success',
        'Reversal Verified',
        rev.output_text === sampleText
          ? 'Recovered string matches original 100%.'
          : 'Reversal completed.',
      );
    } catch (err) {
      onNotify('error', 'Reversal Failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!result) return;
    setSaving(true);
    try {
      const saved = await labApi.saveExperiment({
        sample_name: sampleName,
        original_text: sampleText,
        technique: result.technique_label,
        category: 'obfuscation',
        transformed_text: result.output_text,
        reversed_text: reversedText ?? result.reversed_preview ?? sampleText,
        reversibility_verified: result.reversibility_verified,
        processing_ms: result.processing_ms,
        metadata: result.metadata,
      });
      onExperimentSaved();
      onNotify('success', 'Experiment Saved', `Stored ${saved.experiment_code} in SQLite.`);
    } catch (err) {
      onNotify('error', 'Save Failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TECHNIQUES.map((t) => {
          const active = technique === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTechnique(t.id)}
              className={`glass-panel rounded-2xl p-4 text-left transition ${
                active
                  ? 'border-[#8B5CF6]/65 bg-[#8B5CF6]/10 ring-1 ring-[#8B5CF6]/35'
                  : 'hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-[#8B5CF6]/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#C4B5FD]">
                  {t.badge}
                </span>
                {active && <span className="h-2 w-2 rounded-full bg-[#00C8FF]" aria-hidden="true" />}
              </div>
              <h2 className="mt-3 font-display text-sm font-semibold text-[#EAF2FF]">{t.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#8293AA]">{t.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <StatusBadge status="DISPLAY-ONLY" />
          <p className="text-xs text-[#8293AA]">
            Non-executable text representation for controlled signature &amp; structure analysis.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={runTransform}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3978FF] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            {loading ? 'Processing...' : 'Apply Obfuscation'}
          </button>
          {result && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={runReverse}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#EAF2FF] transition hover:border-[#18C98B]/45 hover:text-[#18C98B]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Run Reversal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#18C98B] px-3.5 py-2 text-xs font-semibold text-[#080D18] transition hover:brightness-110"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Save Experiment
              </button>
              <button
                type="button"
                onClick={() => onNavigate('detection')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#00C8FF]/40 bg-[#00C8FF]/15 px-3.5 py-2 text-xs font-semibold text-[#00C8FF]"
              >
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Simulate Detection
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodePanel
          title="Original Harmless Sample"
          badge={`${sampleText.length} CHARS`}
          code={sampleText}
          onCopySuccess={() => onNotify('success', 'Copied', 'Original sample copied.')}
        />
        <CodePanel
          title={result ? result.technique_label : 'Obfuscated Preview'}
          badge={result ? `${result.output_length} CHARS` : 'READY'}
          code={result?.output_text ?? ''}
          downloadName={result ? `${result.technique}_obfuscated.txt` : undefined}
          showCursor
          onCopySuccess={() => onNotify('success', 'Copied', 'Obfuscated preview copied.')}
        />
      </div>

      {result && (
        <div className="glass-panel space-y-3 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#18C98B]" aria-hidden="true" />
              <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
                Reversibility Verification
              </h3>
              <StatusBadge status={result.reversibility_verified ? 'VERIFIED' : 'FAILED'} />
            </div>
            <span className="font-mono text-xs text-[#8293AA]">
              Expansion: {result.input_length} → {result.output_length} chars ({result.processing_ms} ms)
            </span>
          </div>

          {reversedText !== null && (
            <CodePanel
              title="Reconstructed Plain Text (After Reversal)"
              badge={reversedText === sampleText ? 'EXACT MATCH' : 'MISMATCH'}
              code={reversedText}
              maxHeightClass="max-h-40"
              onCopySuccess={() => onNotify('success', 'Copied', 'Reconstructed text copied.')}
            />
          )}
        </div>
      )}

      <div className="glass-panel rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#00C8FF]" aria-hidden="true" />
          <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
            Session Obfuscation History
          </h3>
        </div>
        {history.length === 0 ? (
          <p className="mt-3 text-xs text-[#8293AA]">
            Apply an obfuscation technique above to inspect transformations in your session history.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {history.map((item, idx) => (
              <li
                key={idx}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080D18]/70 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-[#EAF2FF]">{item.technique_label}</span>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[#8293AA]">
                    {item.output_text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResult(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-[#00C8FF] hover:bg-white/5"
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  Inspect
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
