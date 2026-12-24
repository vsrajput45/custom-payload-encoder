import { useState, type KeyboardEvent } from 'react';
import { Eraser, Play } from 'lucide-react';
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
      onNotify('warning', 'Empty input', 'Select or enter text to inspect.');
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
        'Simulation complete',
        `Path 1: ${res.path1_direct.overall_state} · Path 2: ${res.path2_decoding_assisted.overall_state}`,
      );
    } catch (err) {
      onNotify('error', 'Simulation failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const runRepresentationShiftDemo = async () => {
    const demoText = sampleText || 'LAB_TEST_MARKER: Controlled test string';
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
        'Base64 comparison ready',
        'Original matched Path 1; Base64 was not matched by Path 1, and Path 2 matched after decoding.',
      );
    } catch (err) {
      onNotify('error', 'Comparison failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runSimulation();
    }
  };

  return (
    <div className="space-y-4">
      <section className="workbench-panel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] px-4 py-2.5">
          <div>
            <h1 className="text-[15px] font-semibold text-[#E6EDF3]">Detection Simulator</h1>
            <p className="text-[12px] text-[#8B949E]">
              Compares Path 1 (direct matching) with Path 2 (normalization and decoding) on harmless test signatures.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={runRepresentationShiftDemo}
            className="inline-flex h-8 items-center rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70 disabled:opacity-60"
          >
            Run Base64 Comparison
          </button>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSourceMode('original')}
                className={`h-8 rounded-[6px] border px-2.5 text-[12px] ${
                  sourceMode === 'original'
                    ? 'border-[#2F81F7] bg-[#21262D] font-medium text-[#E6EDF3]'
                    : 'border-[#30363D] bg-[#0D1117] text-[#8B949E]'
                }`}
              >
                Original Sample
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('transformed')}
                className={`h-8 rounded-[6px] border px-2.5 text-[12px] ${
                  sourceMode === 'transformed'
                    ? 'border-[#2F81F7] bg-[#21262D] font-medium text-[#E6EDF3]'
                    : 'border-[#30363D] bg-[#0D1117] text-[#8B949E]'
                }`}
              >
                Last Output ({lastTechnique || 'None'})
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('custom')}
                className={`h-8 rounded-[6px] border px-2.5 text-[12px] ${
                  sourceMode === 'custom'
                    ? 'border-[#2F81F7] bg-[#21262D] font-medium text-[#E6EDF3]'
                    : 'border-[#30363D] bg-[#0D1117] text-[#8B949E]'
                }`}
              >
                Custom Text
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sim-xor-key" className="text-[12px] text-[#8B949E]">
                Optional XOR Key:
              </label>
              <input
                id="sim-xor-key"
                type="text"
                value={xorKey}
                onChange={(e) => setXorKey(e.target.value)}
                placeholder="Key for Path 2"
                className="h-8 w-40 rounded-[6px] border border-[#30363D] bg-[#010409] px-2.5 font-mono text-[13px] text-[#E6EDF3] placeholder-[#8B949E]/60"
              />
            </div>
          </div>

          {sourceMode === 'custom' ? (
            <textarea
              aria-label="Custom inspection text"
              rows={4}
              value={customContent}
              onKeyDown={handleKeyDown}
              onChange={(e) => setCustomContent(e.target.value)}
              placeholder="Paste encoded, obfuscated, or plain text to inspect..."
              className="w-full rounded-[6px] border border-[#30363D] bg-[#010409] p-3 font-mono text-[13px] text-[#E6EDF3] placeholder-[#8B949E]/60"
            />
          ) : (
            <div className="rounded-[6px] border border-[#30363D] bg-[#010409] p-3 font-mono text-[13px] break-all text-[#E6EDF3]">
              {activeContent || 'No input selected.'}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={runSimulation}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 text-[13px] font-medium text-white hover:bg-[#388BFD] disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{loading ? 'Inspecting...' : 'Run Detection'}</span>
              <kbd className="ml-1 rounded bg-black/25 px-1 font-mono text-[10px]">Ctrl+Enter</kbd>
            </button>
            {sourceMode === 'custom' && (
              <button
                type="button"
                onClick={() => setCustomContent('')}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[13px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
              >
                <Eraser className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {baselineDemo && (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="workbench-panel p-3">
            <p className="text-[11px] uppercase text-[#8B949E]">1. Original Text</p>
            <div className="mt-1.5">
              <StatusBadge status={baselineDemo.original.path1_direct.overall_state} />
            </div>
            <p className="mt-1.5 text-[12px] text-[#8B949E]">
              Plain-text marker matched directly in Path 1.
            </p>
          </div>
          <div className="workbench-panel p-3">
            <p className="text-[11px] uppercase text-[#8B949E]">2. Base64 (Path 1)</p>
            <div className="mt-1.5">
              <StatusBadge status={baselineDemo.transformed.path1_direct.overall_state} />
            </div>
            <p className="mt-1.5 text-[12px] text-[#8B949E]">
              Not matched by the simulated signature check in Path 1.
            </p>
          </div>
          <div className="workbench-panel p-3">
            <p className="text-[11px] uppercase text-[#8B949E]">3. Decoded (Path 2)</p>
            <div className="mt-1.5">
              <StatusBadge status={baselineDemo.transformed.path2_decoding_assisted.overall_state} />
            </div>
            <p className="mt-1.5 text-[12px] text-[#8B949E]">
              Path 2 decoded via {baselineDemo.transformed.path2_decoding_assisted.recovered_via}.
            </p>
          </div>
        </section>
      )}

      {result && (
        <div className="space-y-4">
          <div className="workbench-panel p-4">
            <p className="text-[13px] font-medium text-[#E6EDF3]">
              {result.representation_evasion_observed
                ? 'Not matched in Path 1 after text transformation; matched in Path 2 after decoding'
                : 'Simulation Result'}
            </p>
            <p className="mt-1 text-[13px] text-[#8B949E]">{result.analysis_explanation}</p>
            <p className="mt-1.5 font-mono text-[11px] text-[#8B949E]">{result.disclaimer}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {[result.path1_direct, result.path2_decoding_assisted].map((path, idx) => (
              <section key={path.path_name} className="workbench-panel space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] pb-2.5">
                  <div>
                    <h2 className="text-[14px] font-semibold text-[#E6EDF3]">{path.path_name}</h2>
                    <p className="font-mono text-[11px] text-[#8B949E]">{path.detection_method}</p>
                  </div>
                  <StatusBadge status={path.overall_state} />
                </div>

                <p className="text-[12px] text-[#8B949E]">{path.inspection_status}</p>

                {idx === 1 && path.recovered_text && (
                  <CodePanel
                    title={`Decoded Text (${path.recovered_via ?? 'Normalized'})`}
                    code={path.recovered_text}
                    maxHeightClass="max-h-28"
                    onCopySuccess={() => onNotify('success', 'Copied', 'Decoded text copied.')}
                  />
                )}

                <div
                  tabIndex={0}
                  role="region"
                  aria-label={`${path.path_name} signature table`}
                  className="table-wrapper"
                >
                  <table className="lab-table text-left text-[12px]">
                    <thead>
                      <tr className="text-[11px] uppercase text-[#8B949E]">
                        <th scope="col" className="px-2.5 py-2 font-medium">Signature</th>
                        <th scope="col" className="px-2.5 py-2 font-medium">Method</th>
                        <th scope="col" className="px-2.5 py-2 font-medium">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#30363D]">
                      {path.matches.map((m) => (
                        <tr key={m.signature_id} className="h-9 hover:bg-[#1C2128]">
                          <td className="px-2.5 py-1.5 font-mono text-[#E6EDF3]">
                            {m.signature_name}
                          </td>
                          <td className="px-2.5 py-1.5 font-mono text-[#8B949E]">
                            {m.detection_method}
                          </td>
                          <td className="px-2.5 py-1.5">
                            <StatusBadge status={m.match_result} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      <section className="workbench-panel p-4">
        <h2 className="text-[14px] font-semibold text-[#E6EDF3]">
          Harmless Test Signatures ({signatures.length})
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="sig-catalog-caption"
          className="table-wrapper mt-2"
        >
          <table className="lab-table text-left text-[12px]">
            <caption id="sig-catalog-caption" className="visually-hidden">
              Harmless test signatures used by the detection simulator
            </caption>
            <thead>
              <tr className="text-[11px] uppercase text-[#8B949E]">
                <th scope="col" className="px-2.5 py-2 font-medium">ID</th>
                <th scope="col" className="px-2.5 py-2 font-medium">Pattern</th>
                <th scope="col" className="px-2.5 py-2 font-medium">Category</th>
                <th scope="col" className="px-2.5 py-2 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#30363D]">
              {signatures.map((sig) => (
                <tr key={sig.id} className="h-9 hover:bg-[#1C2128]">
                  <td className="px-2.5 py-1.5 font-mono text-[#8B949E]">{sig.id}</td>
                  <td className="px-2.5 py-1.5 font-mono text-[#E6EDF3]">{sig.pattern}</td>
                  <td className="px-2.5 py-1.5 text-[#8B949E]">{sig.category}</td>
                  <td className="px-2.5 py-1.5 text-[#8B949E]">{sig.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
