import { useState, type KeyboardEvent } from 'react';
import { Eraser, Play, RotateCcw, Save, ShieldAlert } from 'lucide-react';
import { CodePanel } from '../components/CodePanel';
import { StatusBadge } from '../components/StatusBadge';
import { labApi } from '../services/api';
import type { NavSection, ObfuscateResponse, ObfuscationTechnique } from '../types/lab';

interface ObfuscationLabPageProps {
  sampleText: string;
  sampleName: string;
  onChangeSample: (text: string, name?: string) => void;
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
}> = [
  {
    id: 'char_split',
    title: 'Character Splitting',
    desc: 'Splits text into quoted single-character tokens joined by +.',
  },
  {
    id: 'random_separator',
    title: 'Random Separator',
    desc: 'Inserts visible non-executable separators inside [DISPLAY-STREAM]::.',
  },
  {
    id: 'escape_sequence',
    title: 'Escape Sequences',
    desc: 'Encodes characters as \\xHH and \\uHHHH text escapes.',
  },
  {
    id: 'char_substitution',
    title: 'Character Substitution',
    desc: 'Applies a reversible 1-to-1 printable ASCII mapping.',
  },
];

export function ObfuscationLabPage({
  sampleText,
  sampleName,
  onChangeSample,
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
      onNotify('warning', 'Empty input', 'Enter a harmless test string first.');
      return;
    }
    setLoading(true);
    setReversedText(null);
    try {
      const res = await labApi.obfuscate(sampleText, technique, 'obfuscate');
      setResult(res);
      setHistory((prev) => [res, ...prev].slice(0, 8));
      onResultReady({
        originalText: sampleText,
        transformedText: res.output_text,
        technique: res.technique_label,
        category: 'obfuscation',
        processingMs: res.processing_ms,
        reversibilityVerified: res.reversibility_verified,
      });
      onNotify('success', 'Obfuscation applied', `${res.technique_label} (${res.processing_ms} ms).`);
    } catch (err) {
      onNotify('error', 'Obfuscation error', err instanceof Error ? err.message : 'Failed');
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
        'Reversal complete',
        rev.output_text === sampleText
          ? 'Reversed text matches the original input.'
          : 'Reversal completed.',
      );
    } catch (err) {
      onNotify('error', 'Reversal failed', err instanceof Error ? err.message : 'Failed');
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
      onNotify('success', 'Saved', `Saved as ${saved.experiment_code}.`);
    } catch (err) {
      onNotify('error', 'Save failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runTransform();
    }
  };

  const activeDesc = TECHNIQUES.find((t) => t.id === technique)?.desc ?? '';
  const byteCount = new TextEncoder().encode(sampleText).length;

  return (
    <div className="space-y-4">
      <section className="workbench-panel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] px-4 py-2.5">
          <div>
            <h1 className="text-[15px] font-semibold text-[#E6EDF3]">Obfuscation Lab</h1>
            <p className="text-[12px] text-[#8B949E]">
              Display-only, non-executable string transformations with reversible decoding.
            </p>
          </div>
          <StatusBadge status="DISPLAY-ONLY" />
        </div>

        <div className="space-y-3 p-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {TECHNIQUES.map((t) => {
              const active = technique === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTechnique(t.id)}
                  className={`rounded-[6px] border p-2.5 text-left ${
                    active
                      ? 'border-[#2F81F7] bg-[#21262D]'
                      : 'border-[#30363D] bg-[#0D1117] hover:bg-[#1C2128]'
                  }`}
                >
                  <p className="text-[13px] font-medium text-[#E6EDF3]">{t.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#8B949E]">{t.desc}</p>
                </button>
              );
            })}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] text-[#8B949E]">
              <span>Input Text ({activeDesc})</span>
              <span className="font-mono">
                {sampleText.length} chars · {byteCount} B
              </span>
            </div>
            <textarea
              aria-label="Obfuscation input text"
              rows={4}
              value={sampleText}
              onKeyDown={handleKeyDown}
              onChange={(e) => onChangeSample(e.target.value, 'Custom Sample')}
              placeholder="Enter harmless plain text to transform..."
              className="w-full rounded-[6px] border border-[#30363D] bg-[#010409] p-3 font-mono text-[13px] text-[#E6EDF3] placeholder-[#8B949E]/60"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={runTransform}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 text-[13px] font-medium text-white hover:bg-[#388BFD] disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{loading ? 'Processing...' : 'Apply Obfuscation'}</span>
                <kbd className="ml-1 rounded bg-black/25 px-1 font-mono text-[10px]">Ctrl+Enter</kbd>
              </button>

              <button
                type="button"
                onClick={() => onChangeSample('', 'Custom Sample')}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[13px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
              >
                <Eraser className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>

            {result && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={runReverse}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
                  <span>Run Reversal</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
                >
                  <Save className="h-3.5 w-3.5 text-[#3FB950]" aria-hidden="true" />
                  <span>{saving ? 'Saving...' : 'Save Experiment'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('detection')}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#2F81F7] hover:bg-[#30363D]/70"
                >
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Test in Simulator</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {result && (
        <section className="workbench-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <h2 className="text-[14px] font-semibold text-[#E6EDF3]">{result.technique_label}</h2>
              <StatusBadge status={result.reversibility_verified ? 'VERIFIED' : 'FAILED'} />
            </div>
            <span className="font-mono text-[12px] text-[#8B949E]">
              {result.input_length} → {result.output_length} chars · {result.processing_ms} ms
            </span>
          </div>

          <CodePanel
            title="Obfuscated Output (Display-Only)"
            badge={result.technique}
            code={result.output_text}
            downloadName={`${result.technique}_obfuscated.txt`}
            onCopySuccess={() => onNotify('success', 'Copied', 'Obfuscated output copied.')}
          />

          {reversedText !== null && (
            <CodePanel
              title="Reversed Output"
              badge={reversedText === sampleText ? 'EXACT MATCH' : 'MISMATCH'}
              code={reversedText}
              maxHeightClass="max-h-36"
              onCopySuccess={() => onNotify('success', 'Copied', 'Reversed output copied.')}
            />
          )}
        </section>
      )}

      <section className="workbench-panel p-4">
        <h2 className="text-[14px] font-semibold text-[#E6EDF3]">Session History</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-[13px] text-[#8B949E]">No obfuscation runs in this session yet.</p>
        ) : (
          <div className="table-wrapper mt-2">
            <table className="lab-table text-left text-[12px]">
              <thead>
                <tr className="text-[11px] uppercase text-[#8B949E]">
                  <th scope="col" className="px-2.5 py-2 font-medium">Technique</th>
                  <th scope="col" className="px-2.5 py-2 font-medium">Output Preview</th>
                  <th scope="col" className="px-2.5 py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30363D]">
                {history.map((item, idx) => (
                  <tr key={idx} className="h-9 hover:bg-[#1C2128]">
                    <td className="px-2.5 py-1.5 text-[#E6EDF3]">{item.technique_label}</td>
                    <td className="max-w-md truncate px-2.5 py-1.5 font-mono text-[#8B949E]">
                      {item.output_text}
                    </td>
                    <td className="px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => setResult(item)}
                        className="text-[#2F81F7] hover:underline"
                      >
                        Load
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
