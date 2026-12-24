import { useEffect, useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import { CodePanel } from '../components/CodePanel';
import { StatusBadge } from '../components/StatusBadge';
import { labApi } from '../services/api';
import type { ComparisonResult } from '../types/lab';

interface ComparativePageProps {
  originalText: string;
  transformedText: string;
  technique: string;
  sampleName: string;
  xorKey?: string;
  processingMs?: number;
  reversibilityVerified?: boolean;
  onExperimentSaved: () => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
}

export function ComparativePage({
  originalText,
  transformedText,
  technique,
  sampleName,
  xorKey,
  processingMs,
  reversibilityVerified,
  onExperimentSaved,
  onNotify,
}: ComparativePageProps) {
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const effectiveTransformed = transformedText || originalText;
  const effectiveTechnique = technique || 'Plaintext Baseline';

  const runCompare = async () => {
    if (!originalText.trim() || !effectiveTransformed.trim()) return;
    setLoading(true);
    try {
      const res = await labApi.compare({
        original_text: originalText,
        transformed_text: effectiveTransformed,
        technique: effectiveTechnique,
        xor_key: xorKey,
        processing_ms: processingMs,
        reversibility_verified: reversibilityVerified,
      });
      setComparison(res);
    } catch (err) {
      onNotify('error', 'Comparison failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runCompare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [originalText, effectiveTransformed, effectiveTechnique]);

  const handleSave = async () => {
    if (!comparison) return;
    setSaving(true);
    try {
      const saved = await labApi.saveExperiment({
        sample_name: sampleName,
        original_text: originalText,
        technique: effectiveTechnique,
        category:
          effectiveTechnique.includes('Base64') ||
          effectiveTechnique.includes('XOR') ||
          effectiveTechnique.includes('ROT13')
            ? 'encoding'
            : 'obfuscation',
        transformed_text: effectiveTransformed,
        reversed_text: originalText,
        reversibility_verified: comparison.reversibility_verified,
        processing_ms: comparison.processing_ms,
        xor_key_used: Boolean(xorKey),
        metadata: xorKey ? { xor_key: xorKey } : {},
      });
      onExperimentSaved();
      onNotify('success', 'Saved', `Saved as ${saved.experiment_code}.`);
    } catch (err) {
      onNotify('error', 'Save failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="workbench-panel flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div>
          <h1 className="text-[15px] font-semibold text-[#E6EDF3]">Comparative Analysis</h1>
          <p className="text-[12px] text-[#8B949E]">
            Active technique: <span className="font-mono text-[#E6EDF3]">{effectiveTechnique}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={runCompare}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#8B949E] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={saving || !comparison}
            onClick={handleSave}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 text-[12px] font-medium text-white hover:bg-[#388BFD] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save Experiment</span>
          </button>
        </div>
      </section>

      {comparison && (
        <section className="workbench-panel p-4">
          <h2 className="text-[13px] font-semibold text-[#E6EDF3]">Processing Pipeline</h2>
          <div className="mt-2.5 grid grid-cols-1 gap-2 md:grid-cols-5">
            {comparison.pipeline_stages.map((st) => (
              <div
                key={st.stage}
                className="rounded-[6px] border border-[#30363D] bg-[#0D1117] p-2.5"
              >
                <p className="font-mono text-[11px] font-medium text-[#8B949E]">{st.stage}</p>
                <div className="mt-1">
                  <StatusBadge status={st.status} />
                </div>
                <p className="mt-1 truncate text-[11px] text-[#8B949E]">{st.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodePanel
          title="Original Input"
          code={originalText}
          onCopySuccess={() => onNotify('success', 'Copied', 'Original text copied.')}
        />
        <CodePanel
          title={`Transformed (${effectiveTechnique})`}
          code={effectiveTransformed}
          onCopySuccess={() => onNotify('success', 'Copied', 'Transformed output copied.')}
        />
      </div>

      {comparison && (
        <section className="workbench-panel p-4">
          <h2 className="text-[14px] font-semibold text-[#E6EDF3]">Comparison Matrix</h2>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="compare-matrix-caption"
            className="table-wrapper mt-2"
          >
            <table className="lab-table text-left text-[12px]">
              <caption id="compare-matrix-caption" className="visually-hidden">
                Comparison between original and transformed samples
              </caption>
              <thead>
                <tr className="text-[11px] uppercase text-[#8B949E]">
                  <th scope="col" className="px-2.5 py-2 font-medium">Metric</th>
                  <th scope="col" className="px-2.5 py-2 font-medium">Original</th>
                  <th scope="col" className="px-2.5 py-2 font-medium">Transformed</th>
                  <th scope="col" className="px-2.5 py-2 font-medium">Delta / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30363D] font-mono">
                <tr className="h-9 hover:bg-[#1C2128]">
                  <th scope="row" className="px-2.5 py-1.5 font-sans font-medium text-[#E6EDF3]">
                    Character Count
                  </th>
                  <td className="px-2.5 py-1.5 text-[#E6EDF3]">{comparison.original_length}</td>
                  <td className="px-2.5 py-1.5 text-[#E6EDF3]">{comparison.transformed_length}</td>
                  <td className="px-2.5 py-1.5 text-[#D29922]">
                    {comparison.length_delta >= 0 ? `+${comparison.length_delta}` : comparison.length_delta} chars ({comparison.length_ratio}x)
                  </td>
                </tr>
                <tr className="h-9 hover:bg-[#1C2128]">
                  <th scope="row" className="px-2.5 py-1.5 font-sans font-medium text-[#E6EDF3]">
                    UTF-8 Byte Size
                  </th>
                  <td className="px-2.5 py-1.5 text-[#E6EDF3]">{comparison.original_bytes} B</td>
                  <td className="px-2.5 py-1.5 text-[#E6EDF3]">{comparison.transformed_bytes} B</td>
                  <td className="px-2.5 py-1.5 text-[#D29922]">
                    {comparison.byte_delta >= 0 ? `+${comparison.byte_delta}` : comparison.byte_delta} B
                  </td>
                </tr>
                <tr className="h-9 hover:bg-[#1C2128]">
                  <th scope="row" className="px-2.5 py-1.5 font-sans font-medium text-[#E6EDF3]">
                    Technique
                  </th>
                  <td className="px-2.5 py-1.5 text-[#8B949E]">Plaintext</td>
                  <td className="px-2.5 py-1.5 text-[#E6EDF3]">{comparison.technique}</td>
                  <td className="px-2.5 py-1.5">
                    <StatusBadge status={comparison.reversibility_verified ? 'VERIFIED' : 'FAILED'} />
                  </td>
                </tr>
                <tr className="h-9 hover:bg-[#1C2128]">
                  <th scope="row" className="px-2.5 py-1.5 font-sans font-medium text-[#E6EDF3]">
                    Path 1 Direct Match
                  </th>
                  <td className="px-2.5 py-1.5">
                    <StatusBadge status={comparison.original_detection} />
                  </td>
                  <td className="px-2.5 py-1.5">
                    <StatusBadge status={comparison.path1_detection} />
                  </td>
                  <td className="px-2.5 py-1.5 text-[#8B949E]">Static string check</td>
                </tr>
                <tr className="h-9 hover:bg-[#1C2128]">
                  <th scope="row" className="px-2.5 py-1.5 font-sans font-medium text-[#E6EDF3]">
                    Path 2 Decoded Check
                  </th>
                  <td className="px-2.5 py-1.5 text-[#8B949E]">Normalized</td>
                  <td className="px-2.5 py-1.5">
                    <StatusBadge status={comparison.path2_detection} />
                  </td>
                  <td className="px-2.5 py-1.5 text-[#3FB950]">{comparison.processing_ms} ms</td>
                </tr>
                <tr className="h-9 hover:bg-[#1C2128]">
                  <th scope="row" className="px-2.5 py-1.5 font-sans font-medium text-[#E6EDF3]">
                    SHA-256 Digest
                  </th>
                  <td className="max-w-44 truncate px-2.5 py-1.5 text-[11px] text-[#8B949E]">
                    {comparison.original_sha256}
                  </td>
                  <td className="max-w-44 truncate px-2.5 py-1.5 text-[11px] text-[#E6EDF3]">
                    {comparison.transformed_sha256}
                  </td>
                  <td className="px-2.5 py-1.5 text-[#8B949E]">
                    {comparison.original_sha256 === comparison.transformed_sha256 ? 'IDENTICAL' : 'CHANGED'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
