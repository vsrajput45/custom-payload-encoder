import { useEffect, useState } from 'react';
import { ArrowRight, GitCompareArrows, RefreshCw, Save } from 'lucide-react';
import { motion } from 'framer-motion';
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
      onNotify('error', 'Comparison Failed', err instanceof Error ? err.message : 'Failed');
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
      onNotify('success', 'Comparison Saved', `Stored as ${saved.experiment_code}.`);
    } catch (err) {
      onNotify('error', 'Save Failed', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00C8FF]/15 text-[#00C8FF]">
            <GitCompareArrows className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#EAF2FF]">
              Side-by-Side Representation Comparison
            </h2>
            <p className="text-xs text-[#8293AA]">
              Active Technique: <span className="font-mono text-[#00C8FF]">{effectiveTechnique}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={runCompare}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#EAF2FF] hover:border-[#00C8FF]/45"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh Diff
          </button>
          <button
            type="button"
            disabled={saving || !comparison}
            onClick={handleSave}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#18C98B] px-3.5 py-2 text-xs font-semibold text-[#080D18] hover:brightness-110 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save to Experiment History
          </button>
        </div>
      </div>

      {comparison && (
        <div className="glass-panel rounded-2xl p-5">
          <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
            Visual Transformation &amp; Inspection Pipeline
          </h3>
          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            {comparison.pipeline_stages.map((st, idx) => (
              <div key={st.stage} className="flex flex-1 items-center gap-2">
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
                  className="flex-1 rounded-xl border border-white/10 bg-[#080D18]/80 p-3"
                >
                  <p className="font-mono text-[11px] font-semibold text-[#00C8FF]">{st.stage}</p>
                  <div className="mt-1.5">
                    <StatusBadge status={st.status} />
                  </div>
                  <p className="mt-1.5 truncate text-[11px] text-[#8293AA]">{st.detail}</p>
                </motion.div>
                {idx < comparison.pipeline_stages.length - 1 && (
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-[#8293AA] lg:block" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodePanel
          title="Original Plain-Text Sample"
          badge={comparison ? `${comparison.original_length} CHARS / ${comparison.original_bytes} B` : undefined}
          code={originalText}
          onCopySuccess={() => onNotify('success', 'Copied', 'Original sample copied.')}
        />
        <CodePanel
          title={`Transformed (${effectiveTechnique})`}
          badge={comparison ? `${comparison.transformed_length} CHARS / ${comparison.transformed_bytes} B` : undefined}
          code={effectiveTransformed}
          showCursor
          onCopySuccess={() => onNotify('success', 'Copied', 'Transformed output copied.')}
        />
      </div>

      {comparison && (
        <div className="glass-panel rounded-2xl p-5">
          <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
            Comparative Parameter Matrix
          </h3>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="compare-matrix-caption"
            className="table-wrapper mt-3"
          >
            <table className="lab-table text-left text-xs">
              <caption id="compare-matrix-caption" className="visually-hidden">
                Side-by-side comparison parameters between original and transformed samples
              </caption>
              <thead>
                <tr className="text-[#8293AA]">
                  <th scope="col" className="px-3 py-2.5 font-medium">Parameter</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Original</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Transformed</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Indicator / Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                <tr>
                  <th scope="row" className="px-3 py-2.5 font-sans font-medium text-[#EAF2FF]">
                    Content / Character Count
                  </th>
                  <td className="px-3 py-2.5 text-[#EAF2FF]">{comparison.original_length}</td>
                  <td className="px-3 py-2.5 text-[#00C8FF]">{comparison.transformed_length}</td>
                  <td className="px-3 py-2.5 text-[#FFB547]">
                    {comparison.length_delta >= 0 ? `+${comparison.length_delta}` : comparison.length_delta} chars ({comparison.length_ratio}x)
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-3 py-2.5 font-sans font-medium text-[#EAF2FF]">
                    UTF-8 Byte Count
                  </th>
                  <td className="px-3 py-2.5 text-[#EAF2FF]">{comparison.original_bytes} B</td>
                  <td className="px-3 py-2.5 text-[#3978FF]">{comparison.transformed_bytes} B</td>
                  <td className="px-3 py-2.5 text-[#FFB547]">
                    {comparison.byte_delta >= 0 ? `+${comparison.byte_delta}` : comparison.byte_delta} bytes
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-3 py-2.5 font-sans font-medium text-[#EAF2FF]">
                    Transformation Technique
                  </th>
                  <td className="px-3 py-2.5 text-[#8293AA]">Plaintext</td>
                  <td className="px-3 py-2.5 text-[#EAF2FF]">{comparison.technique}</td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={comparison.reversibility_verified ? 'VERIFIED' : 'FAILED'} />
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="px-3 py-2.5 font-sans font-medium text-[#EAF2FF]">
                    Path 1 Direct Detection
                  </th>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={comparison.original_detection} />
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={comparison.path1_detection} />
                  </td>
                  <td className="px-3 py-2.5 text-[#8293AA]">Static matching only</td>
                </tr>
                <tr>
                  <th scope="row" className="px-3 py-2.5 font-sans font-medium text-[#EAF2FF]">
                    Path 2 Decoding-Assisted
                  </th>
                  <td className="px-3 py-2.5 text-[#8293AA]">Normalized</td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={comparison.path2_detection} />
                  </td>
                  <td className="px-3 py-2.5 text-[#18C98B]">{comparison.processing_ms} ms</td>
                </tr>
                <tr>
                  <th scope="row" className="px-3 py-2.5 font-sans font-medium text-[#EAF2FF]">
                    SHA-256 Digest
                  </th>
                  <td className="max-w-48 truncate px-3 py-2.5 text-[11px] text-[#8293AA]">
                    {comparison.original_sha256}
                  </td>
                  <td className="max-w-48 truncate px-3 py-2.5 text-[11px] text-[#00C8FF]">
                    {comparison.transformed_sha256}
                  </td>
                  <td className="px-3 py-2.5 text-[#18C98B]">
                    {comparison.original_sha256 === comparison.transformed_sha256 ? 'IDENTICAL' : 'MUTATED'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
