import { useState, type KeyboardEvent } from 'react';
import { Eraser, Play, RotateCcw, Save, ShieldAlert } from 'lucide-react';
import { CodePanel } from '../components/CodePanel';
import { StatusBadge } from '../components/StatusBadge';
import { labApi } from '../services/api';
import type { NavSection, PredefinedSample, TransformResponse } from '../types/lab';

interface EncodingLabPageProps {
  sampleText: string;
  sampleName: string;
  predefinedSamples: PredefinedSample[];
  onChangeSample: (text: string, name?: string) => void;
  onResultReady: (res: {
    originalText: string;
    transformedText: string;
    technique: string;
    category: 'encoding';
    processingMs: number;
    reversibilityVerified: boolean;
    xorKey?: string;
  }) => void;
  onExperimentSaved: () => void;
  onNavigate: (section: NavSection) => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
}

type EngineId = 'Base64' | 'XOR' | 'ROT13';

export function EncodingLabPage({
  sampleText,
  sampleName,
  predefinedSamples,
  onChangeSample,
  onResultReady,
  onExperimentSaved,
  onNavigate,
  onNotify,
}: EncodingLabPageProps) {
  const [activeEngine, setActiveEngine] = useState<EngineId>('Base64');
  const [xorKey, setXorKey] = useState('LAB_KEY_2026');
  const [customInput, setCustomInput] = useState('');
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<TransformResponse | null>(null);

  const effectiveInput = useCustomInput ? customInput : sampleText;
  const inputChars = effectiveInput.length;
  const inputBytes = new TextEncoder().encode(effectiveInput).length;

  const runEngine = async (engine: EngineId, operation: 'encode' | 'decode') => {
    if (!effectiveInput.trim()) {
      onNotify('warning', 'Empty input', 'Enter a harmless test string first.');
      return;
    }
    setActiveEngine(engine);
    setLoading(true);
    try {
      let res: TransformResponse;
      if (engine === 'Base64') {
        res = await labApi.base64(effectiveInput, operation);
      } else if (engine === 'XOR') {
        res = await labApi.xor(effectiveInput, xorKey, operation);
      } else {
        res = await labApi.rot13(effectiveInput, operation);
      }
      setResult(res);
      onResultReady({
        originalText: operation === 'encode' ? effectiveInput : res.output_text,
        transformedText: operation === 'encode' ? res.output_text : effectiveInput,
        technique: engine,
        category: 'encoding',
        processingMs: res.processing_ms,
        reversibilityVerified: res.reversibility_verified,
        xorKey: engine === 'XOR' ? xorKey : undefined,
      });
      onNotify(
        'success',
        `${engine} ${operation === 'encode' ? 'encoded' : 'decoded'}`,
        `${res.processing_ms} ms · round-trip check passed.`,
      );
    } catch (err) {
      onNotify('error', `${engine} error`, err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleShortcut = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runEngine(activeEngine, 'encode');
    }
  };

  const handleSaveExperiment = async () => {
    if (!result) return;
    setSaving(true);
    try {
      const saved = await labApi.saveExperiment({
        sample_name: sampleName,
        original_text: result.operation === 'encode' ? result.original_input : result.output_text,
        technique: result.technique,
        category: 'encoding',
        transformed_text: result.operation === 'encode' ? result.output_text : result.original_input,
        reversed_text: result.reversed_preview ?? result.original_input,
        reversibility_verified: result.reversibility_verified,
        processing_ms: result.processing_ms,
        xor_key_used: result.technique === 'XOR',
        metadata: result.technique === 'XOR' ? { xor_key: xorKey, ...result.metadata } : result.metadata,
      });
      onExperimentSaved();
      onNotify('success', 'Saved', `Saved as ${saved.experiment_code}.`);
    } catch (err) {
      onNotify('error', 'Save failed', err instanceof Error ? err.message : 'Unable to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="workbench-panel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] px-4 py-2.5">
          <div>
            <h1 className="text-[15px] font-semibold text-[#E6EDF3]">Encoding Lab</h1>
            <p className="text-[12px] text-[#8B949E]">
              Base64, keyed XOR hex, and ROT13 reversible transformations on harmless text strings.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {(['Base64', 'XOR', 'ROT13'] as EngineId[]).map((eng) => (
              <button
                key={eng}
                type="button"
                onClick={() => setActiveEngine(eng)}
                className={`h-8 rounded-[6px] border px-3 text-[12px] font-medium ${
                  activeEngine === eng
                    ? 'border-[#2F81F7] bg-[#2F81F7] text-white'
                    : 'border-[#30363D] bg-[#21262D] text-[#E6EDF3] hover:bg-[#30363D]/70'
                }`}
              >
                {eng}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setUseCustomInput(false)}
                className={`h-8 rounded-[6px] border px-2.5 text-[12px] ${
                  !useCustomInput
                    ? 'border-[#2F81F7] bg-[#21262D] font-medium text-[#E6EDF3]'
                    : 'border-[#30363D] bg-[#0D1117] text-[#8B949E]'
                }`}
              >
                Workspace Input
              </button>
              <button
                type="button"
                onClick={() => {
                  setUseCustomInput(true);
                  if (!customInput && result?.output_text) {
                    setCustomInput(result.output_text);
                  }
                }}
                className={`h-8 rounded-[6px] border px-2.5 text-[12px] ${
                  useCustomInput
                    ? 'border-[#2F81F7] bg-[#21262D] font-medium text-[#E6EDF3]'
                    : 'border-[#30363D] bg-[#0D1117] text-[#8B949E]'
                }`}
              >
                Decode / Manual Buffer
              </button>

              {!useCustomInput && predefinedSamples.length > 0 && (
                <select
                  aria-label="Load test sample"
                  value={predefinedSamples.find((s) => s.content === sampleText)?.id ?? ''}
                  onChange={(e) => {
                    const picked = predefinedSamples.find((s) => s.id === e.target.value);
                    if (picked) onChangeSample(picked.content, picked.name);
                  }}
                  className="h-8 rounded-[6px] border border-[#30363D] bg-[#0D1117] px-2.5 text-[12px] text-[#E6EDF3]"
                >
                  <option value="">Load test sample...</option>
                  {predefinedSamples.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {activeEngine === 'XOR' && (
              <div className="flex items-center gap-2">
                <label htmlFor="xor-key-input" className="text-[12px] text-[#8B949E]">
                  XOR Key:
                </label>
                <input
                  id="xor-key-input"
                  type="text"
                  value={xorKey}
                  onChange={(e) => setXorKey(e.target.value)}
                  className="h-8 w-44 rounded-[6px] border border-[#30363D] bg-[#010409] px-2.5 font-mono text-[13px] text-[#E6EDF3]"
                />
              </div>
            )}
          </div>

          <div className="relative">
            <div className="mb-1 flex items-center justify-between text-[11px] text-[#8B949E]">
              <span>
                {useCustomInput ? 'Manual Input / Decode String' : `Sample: ${sampleName}`}
              </span>
              <span className="font-mono">
                {inputChars} chars · {inputBytes} B
              </span>
            </div>
            <textarea
              aria-label="Encoding input text"
              rows={5}
              value={effectiveInput}
              onKeyDown={handleShortcut}
              onChange={(e) => {
                if (useCustomInput) {
                  setCustomInput(e.target.value);
                } else {
                  onChangeSample(e.target.value, 'Custom Sample');
                }
              }}
              placeholder="Enter harmless plain text or encoded string to decode..."
              className="w-full rounded-[6px] border border-[#30363D] bg-[#010409] p-3 font-mono text-[13px] leading-relaxed text-[#E6EDF3] placeholder-[#8B949E]/60"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => runEngine(activeEngine, 'encode')}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 text-[13px] font-medium text-white hover:bg-[#388BFD] disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{activeEngine === 'Base64' ? 'Encode' : 'Transform'}</span>
                <kbd className="ml-1 rounded bg-black/25 px-1 font-mono text-[10px]">Ctrl+Enter</kbd>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => runEngine(activeEngine, 'decode')}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[13px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70 disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
                <span>
                  {activeEngine === 'Base64'
                    ? 'Decode'
                    : activeEngine === 'XOR'
                      ? 'Reverse Hex'
                      : 'Reverse'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (useCustomInput) {
                    setCustomInput('');
                  } else {
                    onChangeSample('', 'Custom Sample');
                  }
                }}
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
                  onClick={() => {
                    setUseCustomInput(true);
                    setCustomInput(result.output_text);
                  }}
                  className="inline-flex h-8 items-center rounded-[6px] border border-[#30363D] bg-[#21262D] px-2.5 text-[12px] text-[#E6EDF3] hover:bg-[#30363D]/70"
                >
                  Load Output to Buffer
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveExperiment}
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

      {result ? (
        <section className="workbench-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <h2 className="text-[14px] font-semibold text-[#E6EDF3]">
                {result.technique} Output ({result.operation})
              </h2>
              <StatusBadge status={result.reversibility_verified ? 'VERIFIED' : 'FAILED'} />
            </div>
            <span className="font-mono text-[12px] text-[#8B949E]">
              {result.input_length} → {result.output_length} chars · {result.processing_ms} ms
            </span>
          </div>

          <CodePanel
            title="Transformed Output"
            badge={result.technique}
            code={result.output_text}
            downloadName={`${result.technique.toLowerCase()}_output.txt`}
            onCopySuccess={() => onNotify('success', 'Copied', 'Transformed output copied.')}
          />

          {result.hex_representation && result.technique !== 'XOR' && (
            <CodePanel
              title="UTF-8 Hexadecimal Bytes"
              code={result.hex_representation}
              maxHeightClass="max-h-32"
              onCopySuccess={() => onNotify('success', 'Copied', 'Hex output copied.')}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#30363D] bg-[#010409] px-3 py-2 font-mono text-[12px]">
            <span className="text-[#8B949E]">
              Round-trip check:{' '}
              <span className={result.reversibility_verified ? 'text-[#3FB950]' : 'text-[#F85149]'}>
                {result.reversibility_verified ? 'Decoded output matches original input' : 'Mismatch'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="text-[#2F81F7] hover:underline"
            >
              Open Comparative Analysis →
            </button>
          </div>
        </section>
      ) : (
        <div className="workbench-panel px-4 py-3 text-[13px] text-[#8B949E]">
          Select an engine above and press Encode / Transform (or Ctrl+Enter) to view output.
        </div>
      )}
    </div>
  );
}
