import { useState } from 'react';
import {
  AlertCircle,
  KeyRound,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CodePanel } from '../components/CodePanel';
import { StatusBadge } from '../components/StatusBadge';
import { labApi } from '../services/api';
import type { DetectionResponse, TestSignature } from '../types/lab';

interface DetectionLabPageProps {
  sampleText: string;
  lastTransformedText: string;
  lastTechnique: string;
  lastXorKey?: string;
  signatures: TestSignature[];
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
}

export function DetectionLabPage({
  sampleText,
  lastTransformedText,
  lastTechnique,
  lastXorKey,
  signatures,
  onNotify,
}: DetectionLabPageProps) {
  const [sourceMode, setSourceMode] = useState<'transformed' | 'original' | 'custom'>(
    lastTransformedText ? 'transformed' : 'original',
  );
  const [customContent, setCustomContent] = useState('');
  const [xorKey, setXorKey] = useState(lastXorKey ?? '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DetectionResponse | null>(null);
  const [baselineDemo, setBaselineDemo] = useState<{
    original: DetectionResponse;
    encodedText: string;
    transformed: DetectionResponse;
  } | null>(null);

  const activeContent =
    sourceMode === 'original'
      ? sampleText
      : sourceMode === 'transformed'
        ? lastTransformedText || sampleText
        : customContent;

  const runSimulation = async () => {
    if (!activeContent.trim()) {
      onNotify('warning', 'Empty Content', 'Select or enter content to inspect.');
      return;
    }
    setLoading(true);
    try {
      const res = await labApi.detect({
        content: activeContent,
        original_text: sampleText,
        technique_hint: sourceMode === 'transformed' ? lastTechnique : undefined,
        xor_key: xorKey.trim() || undefined,
      });
      setResult(res);
      onNotify(
        'info',
        'Detection Simulation Complete',
        `Path 1: ${res.path1_direct.overall_state} · Path 2: ${res.path2_decoding_assisted.overall_state}`,
      );
    } catch (err) {
      onNotify('error', 'Simulation Failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const runRepresentationShiftDemo = async () => {
    const demoText = sampleText || 'LAB_TEST_MARKER: Controlled verification string';
    setLoading(true);
    try {
      const origRes = await labApi.detect({ content: demoText });
      const b64 = await labApi.base64(demoText, 'encode');
      const transRes = await labApi.detect({
        content: b64.output_text,
        original_text: demoText,
        technique_hint: 'Base64',
      });
      setBaselineDemo({
        original: origRes,
        encodedText: b64.output_text,
        transformed: transRes,
      });
      setResult(transRes);
      onNotify(
        'success',
        'Representation Shift Demonstrated',
        'Original matched Path 1; Base64 evaded Path 1 but was recovered by Path 2.',
      );
    } catch (err) {
      onNotify('error', 'Demo Failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl border border-[#00C8FF]/25 p-5 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#00C8FF]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#EAF2FF]">
              Two-Path Academic Signature Simulator
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#8293AA]">
            Compares <strong className="text-[#EAF2FF]">Path 1 (Direct Static Matching)</strong> against{' '}
            <strong className="text-[#00C8FF]">Path 2 (Normalization &amp; Decoding-Assisted Inspection)</strong>.
            Never represents real antivirus, EDR, or firewall bypass.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={runRepresentationShiftDemo}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#00C8FF] to-[#3978FF] px-4 py-2 text-xs font-semibold text-[#080D18] transition hover:brightness-110 disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Demonstrate Representation Shift
        </button>
      </div>

      {baselineDemo && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="glass-panel rounded-2xl border-[#FF5263]/35 p-4">
            <p className="font-mono text-[11px] uppercase text-[#8293AA]">Stage 1 · Raw Original</p>
            <p className="mt-1 text-sm font-semibold text-[#EAF2FF]">Plain-Text Marker</p>
            <div className="mt-2">
              <StatusBadge status={baselineDemo.original.path1_direct.overall_state} />
            </div>
            <p className="mt-2 text-xs text-[#8293AA]">
              Exact string pattern is directly visible to Path 1 matching.
            </p>
          </div>
          <div className="glass-panel rounded-2xl border-[#18C98B]/35 p-4">
            <p className="font-mono text-[11px] uppercase text-[#8293AA]">
              Stage 2 · Transformed (Base64)
            </p>
            <p className="mt-1 truncate font-mono text-xs text-[#00C8FF]">
              {baselineDemo.encodedText}
            </p>
            <div className="mt-2">
              <StatusBadge status={baselineDemo.transformed.path1_direct.overall_state} />
            </div>
            <p className="mt-2 text-xs text-[#8293AA]">
              Missed by Path 1 merely because the surface string representation changed.
            </p>
          </div>
          <div className="glass-panel rounded-2xl border-[#00C8FF]/40 p-4">
            <p className="font-mono text-[11px] uppercase text-[#8293AA]">
              Stage 3 · Decoding-Assisted (Path 2)
            </p>
            <p className="mt-1 text-sm font-semibold text-[#EAF2FF]">
              {baselineDemo.transformed.path2_decoding_assisted.recovered_via}
            </p>
            <div className="mt-2">
              <StatusBadge status={baselineDemo.transformed.path2_decoding_assisted.overall_state} />
            </div>
            <p className="mt-2 text-xs text-[#8293AA]">
              Safe normalization &amp; decoding recovers the underlying text and restores detection.
            </p>
          </div>
        </div>
      )}

      <div className="glass-panel space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSourceMode('original')}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                sourceMode === 'original'
                  ? 'bg-[#00C8FF]/20 text-[#00C8FF]'
                  : 'bg-white/5 text-[#8293AA] hover:text-[#EAF2FF]'
              }`}
            >
              Original Sample
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('transformed')}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                sourceMode === 'transformed'
                  ? 'bg-[#00C8FF]/20 text-[#00C8FF]'
                  : 'bg-white/5 text-[#8293AA] hover:text-[#EAF2FF]'
              }`}
            >
              Last Transformed ({lastTechnique || 'None'})
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('custom')}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                sourceMode === 'custom'
                  ? 'bg-[#00C8FF]/20 text-[#00C8FF]'
                  : 'bg-white/5 text-[#8293AA] hover:text-[#EAF2FF]'
              }`}
            >
              Custom Inspection Text
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#080D18] px-2.5 py-1">
              <KeyRound className="h-3.5 w-3.5 text-[#8293AA]" aria-hidden="true" />
              <input
                type="text"
                aria-label="Optional XOR key for Path 2 inspection"
                value={xorKey}
                onChange={(e) => setXorKey(e.target.value)}
                placeholder="Optional XOR key..."
                className="w-36 bg-transparent font-mono text-xs text-[#EAF2FF] placeholder-[#8293AA]/60 focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={runSimulation}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#00C8FF] px-4 py-2 text-xs font-semibold text-[#080D18] transition hover:brightness-110 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {loading ? 'Inspecting...' : 'Run Detection Analysis'}
            </button>
          </div>
        </div>

        {sourceMode === 'custom' ? (
          <textarea
            aria-label="Custom inspection text"
            rows={4}
            value={customContent}
            onChange={(e) => setCustomContent(e.target.value)}
            placeholder="Paste any encoded, obfuscated, or plain text to simulate two-path signature detection..."
            className="w-full rounded-xl border border-white/15 bg-[#080D18] p-3 font-mono text-xs text-[#EAF2FF] focus:border-[#00C8FF] focus:outline-none"
          />
        ) : (
          <div className="rounded-xl border border-white/10 bg-[#080D18]/80 p-3 font-mono text-xs break-all text-[#EAF2FF]">
            {activeContent || 'No content selected.'}
          </div>
        )}
      </div>

      {result && (
        <div className="space-y-6">
          <div
            className={`flex items-start gap-3 rounded-2xl border p-4 ${
              result.representation_evasion_observed
                ? 'border-[#FFB547]/45 bg-[#FFB547]/10'
                : 'border-[#00C8FF]/35 bg-[#00C8FF]/10'
            }`}
          >
            <AlertCircle
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                result.representation_evasion_observed ? 'text-[#FFB547]' : 'text-[#00C8FF]'
              }`}
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#EAF2FF]">
                {result.representation_evasion_observed
                  ? 'Representation Change Masked Static Signature in Path 1'
                  : 'Two-Path Inspection Summary'}
              </p>
              <p className="text-xs leading-relaxed text-[#EAF2FF]/85">
                {result.analysis_explanation}
              </p>
              <p className="font-mono text-[11px] text-[#8293AA]">{result.disclaimer}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {[result.path1_direct, result.path2_decoding_assisted].map((path, idx) => (
              <div key={path.path_name} className="glass-panel flex flex-col gap-4 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
                      {path.path_name}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#8293AA]">
                      Method: {path.detection_method}
                    </p>
                  </div>
                  <StatusBadge status={path.overall_state} />
                </div>

                <p className="text-xs text-[#8293AA]">{path.inspection_status}</p>

                {idx === 1 && path.recovered_text && (
                  <CodePanel
                    title={`Recovered Text (${path.recovered_via ?? 'Decoded'})`}
                    code={path.recovered_text}
                    maxHeightClass="max-h-32"
                    onCopySuccess={() => onNotify('success', 'Copied', 'Recovered text copied.')}
                  />
                )}

                <div
                  tabIndex={0}
                  role="region"
                  aria-label={`${path.path_name} signature breakdown`}
                  className="table-wrapper"
                >
                  <table className="lab-table text-left text-xs">
                    <thead>
                      <tr className="text-[#8293AA]">
                        <th scope="col" className="px-2.5 py-2 font-medium">Signature</th>
                        <th scope="col" className="px-2.5 py-2 font-medium">Method</th>
                        <th scope="col" className="px-2.5 py-2 font-medium">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {path.matches.map((m) => (
                        <tr key={m.signature_id}>
                          <td className="px-2.5 py-2 font-mono text-[#EAF2FF]">
                            {m.signature_name}
                          </td>
                          <td className="px-2.5 py-2 font-mono text-[11px] text-[#8293AA]">
                            {m.detection_method}
                          </td>
                          <td className="px-2.5 py-2">
                            <StatusBadge status={m.match_result} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass-panel rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#18C98B]" aria-hidden="true" />
          <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
            Predefined Harmless Test Signatures ({signatures.length})
          </h3>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="sig-catalog-caption"
          className="table-wrapper mt-3"
        >
          <table className="lab-table text-left text-xs">
            <caption id="sig-catalog-caption" className="visually-hidden">
              Predefined academic harmless test signatures
            </caption>
            <thead>
              <tr className="text-[#8293AA]">
                <th scope="col" className="px-3 py-2 font-medium">ID</th>
                <th scope="col" className="px-3 py-2 font-medium">Signature Pattern</th>
                <th scope="col" className="px-3 py-2 font-medium">Category</th>
                <th scope="col" className="px-3 py-2 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {signatures.map((sig) => (
                <tr key={sig.id}>
                  <td className="px-3 py-2 font-mono text-[#00C8FF]">{sig.id}</td>
                  <td className="px-3 py-2 font-mono font-semibold text-[#EAF2FF]">
                    {sig.pattern}
                  </td>
                  <td className="px-3 py-2 text-[#8293AA]">{sig.category}</td>
                  <td className="px-3 py-2 text-[#8293AA]">{sig.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
