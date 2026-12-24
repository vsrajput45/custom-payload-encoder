import { useState } from 'react';
import {
  ArrowLeftRight,
  Binary,
  CheckCircle2,
  KeyRound,
  Lock,
  RotateCcw,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { CodePanel } from '../components/CodePanel';
import { StatusBadge } from '../components/StatusBadge';
import { labApi } from '../services/api';
import type { NavSection, TransformResponse } from '../types/lab';

interface EncodingLabPageProps {
  sampleText: string;
  sampleName: string;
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

  const runEngine = async (engine: EngineId, operation: 'encode' | 'decode') => {
    if (!effectiveInput.trim()) {
      onNotify('warning', 'Empty Input', 'Provide a harmless text sample before transforming.');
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
        `${engine} ${operation === 'encode' ? 'Transformed' : 'Reversed'}`,
        `Reversibility verified in ${res.processing_ms} ms.`,
      );
    } catch (err) {
      onNotify('error', `${engine} Error`, err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setLoading(false);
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
      onNotify('success', 'Experiment Saved', `Recorded as ${saved.experiment_code} in SQLite.`);
    } catch (err) {
      onNotify('error', 'Save Failed', err instanceof Error ? err.message : 'Unable to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div
          className={`glass-panel rounded-2xl p-5 transition ${
            activeEngine === 'Base64' ? 'border-[#00C8FF]/55 ring-1 ring-[#00C8FF]/30' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00C8FF]/15 text-[#00C8FF]">
                <Binary className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-[#EAF2FF]">Base64 Engine</h2>
                <p className="text-[11px] text-[#8293AA]">RFC 4648 UTF-8 encoding</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveEngine('Base64')}
              className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-[#8293AA] hover:text-[#EAF2FF]"
            >
              {activeEngine === 'Base64' ? 'Active' : 'Select'}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => runEngine('Base64', 'encode')}
              className="flex-1 rounded-xl bg-[#00C8FF] px-3 py-2 text-xs font-semibold text-[#080D18] transition hover:brightness-110 disabled:opacity-60"
            >
              Encode
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => runEngine('Base64', 'decode')}
              className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#EAF2FF] transition hover:border-[#00C8FF]/45 disabled:opacity-60"
            >
              Decode
            </button>
          </div>
        </div>

        <div
          className={`glass-panel rounded-2xl p-5 transition ${
            activeEngine === 'XOR' ? 'border-[#3978FF]/55 ring-1 ring-[#3978FF]/30' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3978FF]/15 text-[#3978FF]">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-[#EAF2FF]">XOR Engine</h2>
                <p className="text-[11px] text-[#8293AA]">User-key bytewise hex transform</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveEngine('XOR')}
              className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-[#8293AA] hover:text-[#EAF2FF]"
            >
              {activeEngine === 'XOR' ? 'Active' : 'Select'}
            </button>
          </div>
          <div className="mt-3">
            <label htmlFor="xor-key-input" className="block text-[11px] text-[#8293AA]">
              User-Defined XOR Key
            </label>
            <input
              id="xor-key-input"
              type="text"
              value={xorKey}
              onChange={(e) => setXorKey(e.target.value)}
              placeholder="Enter non-empty key..."
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080D18] px-2.5 py-1.5 font-mono text-xs text-[#EAF2FF] focus:border-[#3978FF] focus:outline-none"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => runEngine('XOR', 'encode')}
              className="flex-1 rounded-xl bg-[#3978FF] px-3 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              Transform
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => runEngine('XOR', 'decode')}
              className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#EAF2FF] transition hover:border-[#3978FF]/50 disabled:opacity-60"
            >
              Reverse Hex
            </button>
          </div>
        </div>

        <div
          className={`glass-panel rounded-2xl p-5 transition ${
            activeEngine === 'ROT13' ? 'border-[#8B5CF6]/55 ring-1 ring-[#8B5CF6]/30' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#8B5CF6]">
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-[#EAF2FF]">ROT13 Engine</h2>
                <p className="text-[11px] text-[#8293AA]">Self-inverse +13 letter cipher</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveEngine('ROT13')}
              className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-[#8293AA] hover:text-[#EAF2FF]"
            >
              {activeEngine === 'ROT13' ? 'Active' : 'Select'}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => runEngine('ROT13', 'encode')}
              className="flex-1 rounded-xl bg-[#8B5CF6] px-3 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              Transform
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => runEngine('ROT13', 'decode')}
              className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#EAF2FF] transition hover:border-[#8B5CF6]/50 disabled:opacity-60"
            >
              Reverse
            </button>
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8293AA]">
              Input Source
            </span>
            <button
              type="button"
              onClick={() => setUseCustomInput(false)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                !useCustomInput
                  ? 'bg-[#00C8FF]/20 text-[#00C8FF]'
                  : 'bg-white/5 text-[#8293AA] hover:text-[#EAF2FF]'
              }`}
            >
              Workspace Sample ({sampleName})
            </button>
            <button
              type="button"
              onClick={() => {
                setUseCustomInput(true);
                if (!customInput && result?.output_text) {
                  setCustomInput(result.output_text);
                }
              }}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                useCustomInput
                  ? 'bg-[#00C8FF]/20 text-[#00C8FF]'
                  : 'bg-white/5 text-[#8293AA] hover:text-[#EAF2FF]'
              }`}
            >
              Manual / Decode Input
            </button>
          </div>

          {result && (
            <button
              type="button"
              onClick={() => {
                setUseCustomInput(true);
                setCustomInput(result.output_text);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs text-[#EAF2FF] hover:border-[#00C8FF]/45"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Load Output as Input to Reverse
            </button>
          )}
        </div>

        {useCustomInput ? (
          <textarea
            aria-label="Manual encoding or decoding input"
            rows={4}
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Paste Base64, XOR Hex, or ROT13 string to reverse..."
            className="mt-3 w-full rounded-xl border border-white/15 bg-[#080D18] p-3 font-mono text-xs text-[#EAF2FF] focus:border-[#00C8FF] focus:outline-none"
          />
        ) : (
          <div className="mt-3 rounded-xl border border-white/10 bg-[#080D18]/80 p-3 font-mono text-xs text-[#EAF2FF]">
            {sampleText || 'No sample text active. Visit Payload Input workspace.'}
          </div>
        )}
      </div>

      {result && (
        <div className="glass-panel space-y-5 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-display text-lg font-semibold text-[#EAF2FF]">
                {result.technique} Laboratory Output
              </h3>
              <StatusBadge status={result.reversibility_verified ? 'VERIFIED' : 'FAILED'} />
              <span className="font-mono text-xs text-[#8293AA]">
                {result.input_length} → {result.output_length} chars ({result.output_bytes} bytes) ·{' '}
                {result.processing_ms} ms
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveExperiment}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#18C98B] px-3.5 py-2 text-xs font-semibold text-[#080D18] transition hover:brightness-110 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {saving ? 'Saving...' : 'Save Experiment'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('detection')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#00C8FF]/40 bg-[#00C8FF]/15 px-3.5 py-2 text-xs font-semibold text-[#00C8FF] transition hover:bg-[#00C8FF]/25"
              >
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Test in Detection Simulator
              </button>
              <button
                type="button"
                onClick={() => onNavigate('compare')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#EAF2FF] transition hover:bg-white/10"
              >
                Side-by-Side Compare
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <CodePanel
              title="Before (Input)"
              badge={`${result.input_length} CHARS`}
              code={result.original_input}
              onCopySuccess={() => onNotify('success', 'Copied', 'Input copied to clipboard.')}
            />
            <CodePanel
              title={`After (${result.technique} ${result.operation.toUpperCase()})`}
              badge={`${result.output_length} CHARS`}
              code={result.output_text}
              downloadName={`${result.technique.toLowerCase()}_output.txt`}
              showCursor
              onCopySuccess={() => onNotify('success', 'Copied', 'Transformed output copied.')}
            />
          </div>

          {result.hex_representation && result.technique !== 'XOR' && (
            <CodePanel
              title="Hexadecimal Representation"
              badge="UTF-8 BYTES"
              code={result.hex_representation}
              maxHeightClass="max-h-36"
              onCopySuccess={() => onNotify('success', 'Copied', 'Hex representation copied.')}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#18C98B]/30 bg-[#18C98B]/10 p-3.5 text-xs">
            <div className="flex items-center gap-2 text-[#18C98B]">
              {result.reversibility_verified ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4 shrink-0 text-[#FF5263]" aria-hidden="true" />
              )}
              <span className="font-semibold">
                Restoration Verification:{' '}
                {result.reversibility_verified
                  ? 'Round-trip inverse matches original text byte-for-byte.'
                  : 'Round-trip mismatch.'}
              </span>
            </div>
            <span className="truncate font-mono text-[11px] text-[#EAF2FF]/80">
              Verified preview: {result.reversed_preview?.slice(0, 72)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
