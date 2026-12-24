import { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Eye,
  FileDown,
  Search,
  Trash2,
} from 'lucide-react';
import { CodePanel } from '../components/CodePanel';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusBadge } from '../components/StatusBadge';
import { labApi } from '../services/api';
import type { ExperimentRecord } from '../types/lab';

interface ReportsPageProps {
  onExperimentsChanged: () => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
}

export function ReportsPage({ onExperimentsChanged, onNotify }: ReportsPageProps) {
  const [experiments, setExperiments] = useState<ExperimentRecord[]>([]);
  const [selected, setSelected] = useState<ExperimentRecord | null>(null);
  const [search, setSearch] = useState('');
  const [techniqueFilter, setTechniqueFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [deleteTarget, setDeleteTarget] = useState<ExperimentRecord | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);

  const loadExperiments = async () => {
    try {
      const res = await labApi.listExperiments({
        search: search || undefined,
        technique: techniqueFilter,
        status: statusFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setExperiments(res.items);
      if (selected) {
        const updated = res.items.find((item) => item.id === selected.id) ?? null;
        setSelected(updated);
      } else if (res.items.length > 0) {
        setSelected(res.items[0]);
      }
    } catch (err) {
      onNotify('error', 'Load Failed', err instanceof Error ? err.message : 'Unable to fetch history');
    }
  };

  useEffect(() => {
    loadExperiments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, techniqueFilter, statusFilter, sortBy, sortOrder]);

  const toggleSort = (col: string) => {
    if (sortBy === col) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortOrder('desc');
    }
  };

  const handleDeleteOne = async () => {
    if (!deleteTarget) return;
    try {
      await labApi.deleteExperiment(deleteTarget.id);
      onNotify('info', 'Experiment Deleted', `Removed ${deleteTarget.experiment_code}.`);
      setDeleteTarget(null);
      await loadExperiments();
      onExperimentsChanged();
    } catch (err) {
      onNotify('error', 'Delete Failed', err instanceof Error ? err.message : 'Failed');
    }
  };

  const handleClearAll = async () => {
    try {
      const res = await labApi.clearExperiments();
      setClearAllOpen(false);
      setSelected(null);
      await loadExperiments();
      onExperimentsChanged();
      onNotify('info', 'History Cleared', `Deleted ${res.deleted_count} experiment record(s).`);
    } catch (err) {
      onNotify('error', 'Clear Failed', err instanceof Error ? err.message : 'Failed');
    }
  };

  const uniqueTechniques = Array.from(new Set(experiments.map((e) => e.technique)));

  return (
    <div className="space-y-6">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8293AA]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search experiment history"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, sample, or text..."
              className="rounded-xl border border-white/15 bg-[#080D18] py-2 pl-8 pr-3 text-xs text-[#EAF2FF] placeholder-[#8293AA]/60 focus:border-[#00C8FF] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by technique"
            value={techniqueFilter}
            onChange={(e) => setTechniqueFilter(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#080D18] px-3 py-2 text-xs text-[#EAF2FF] focus:border-[#00C8FF] focus:outline-none"
          >
            <option value="all">All Techniques</option>
            {uniqueTechniques.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Path 1 detection status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#080D18] px-3 py-2 text-xs text-[#EAF2FF] focus:border-[#00C8FF] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="DETECTED">DETECTED</option>
            <option value="NOT DETECTED">NOT DETECTED</option>
            <option value="PARTIALLY MATCHED">PARTIALLY MATCHED</option>
            <option value="UNABLE TO INSPECT">UNABLE TO INSPECT</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={labApi.getCsvDownloadUrl({
              search: search || undefined,
              technique: techniqueFilter,
              status: statusFilter,
            })}
            download="payload_lab_experiments.csv"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#00C8FF]/45 bg-[#00C8FF]/15 px-3.5 py-2 text-xs font-semibold text-[#00C8FF] transition hover:bg-[#00C8FF]/25"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </a>

          {experiments.length > 0 && (
            <button
              type="button"
              onClick={() => setClearAllOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#FF5263]/40 bg-[#FF5263]/10 px-3.5 py-2 text-xs font-medium text-[#FF5263] hover:bg-[#FF5263]/20"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Reset History
            </button>
          )}
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#EAF2FF]">
            Experiment History ({experiments.length})
          </h2>
          <span className="font-mono text-xs text-[#8293AA]">Click row to inspect or export PDF</span>
        </div>

        {experiments.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#8293AA]">
            No experiments match the current filter.
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="exp-history-caption"
            className="table-wrapper"
          >
            <table className="lab-table text-left text-xs">
              <caption id="exp-history-caption" className="visually-hidden">
                Saved cybersecurity experiment records
              </caption>
              <thead>
                <tr className="text-[#8293AA]">
                  <th scope="col" className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('created_at')}
                      className="inline-flex items-center gap-1 font-medium hover:text-[#EAF2FF]"
                    >
                      Experiment ID
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Sample</th>
                  <th scope="col" className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('technique')}
                      className="inline-flex items-center gap-1 font-medium hover:text-[#EAF2FF]"
                    >
                      Technique
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('transformed_length')}
                      className="inline-flex items-center gap-1 font-medium hover:text-[#EAF2FF]"
                    >
                      Size (Orig → Trans)
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Path 1</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Path 2</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {experiments.map((exp) => {
                  const isSel = selected?.id === exp.id;
                  return (
                    <tr
                      key={exp.id}
                      className={isSel ? 'bg-[#00C8FF]/10' : 'hover:bg-white/[0.03]'}
                    >
                      <td className="px-3 py-2.5 font-mono text-[#00C8FF]">{exp.experiment_code}</td>
                      <td className="px-3 py-2.5 text-[#EAF2FF]">{exp.sample_name}</td>
                      <td className="px-3 py-2.5 font-mono text-[#8293AA]">{exp.technique}</td>
                      <td className="px-3 py-2.5 font-mono text-[#EAF2FF]">
                        {exp.original_length} → {exp.transformed_length}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={exp.path1_status} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={exp.path2_status} />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelected(exp)}
                            aria-label={`Inspect ${exp.experiment_code}`}
                            className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-white/15 px-2 py-1 text-[11px] text-[#EAF2FF] hover:border-[#00C8FF]/45"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            View
                          </button>
                          <a
                            href={labApi.getPdfDownloadUrl(exp.id)}
                            download={`${exp.experiment_code}_report.pdf`}
                            aria-label={`Download PDF report for ${exp.experiment_code}`}
                            className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-[#3978FF]/40 bg-[#3978FF]/15 px-2 py-1 text-[11px] text-[#00C8FF] hover:bg-[#3978FF]/25"
                          >
                            <FileDown className="h-3 w-3" aria-hidden="true" />
                            PDF
                          </a>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(exp)}
                            aria-label={`Delete ${exp.experiment_code}`}
                            className="inline-flex min-h-7 items-center rounded-lg border border-[#FF5263]/30 px-2 py-1 text-[11px] text-[#FF5263] hover:bg-[#FF5263]/15"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="glass-panel space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#EAF2FF]">
                Experiment Detail · {selected.experiment_code}
              </h3>
              <p className="mt-0.5 font-mono text-xs text-[#8293AA]">
                {selected.created_at} · {selected.technique} · {selected.processing_ms} ms
              </p>
            </div>
            <a
              href={labApi.getPdfDownloadUrl(selected.id)}
              download={`${selected.experiment_code}_report.pdf`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00C8FF] to-[#3978FF] px-4 py-2 text-xs font-semibold text-[#080D18] transition hover:brightness-110"
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Generate &amp; Download PDF Report
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <CodePanel
              title="Original Sample"
              badge={`${selected.original_length} CHARS / ${selected.original_bytes} B`}
              code={selected.original_text}
              onCopySuccess={() => onNotify('success', 'Copied', 'Original text copied.')}
            />
            <CodePanel
              title="Transformed Representation"
              badge={`${selected.transformed_length} CHARS / ${selected.transformed_bytes} B`}
              code={selected.transformed_text}
              onCopySuccess={() => onNotify('success', 'Copied', 'Transformed output copied.')}
            />
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080D18]/75 p-4 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-[#EAF2FF]">Reversibility:</span>
              <StatusBadge status={selected.reversibility_verified ? 'VERIFIED' : 'FAILED'} />
              <span className="font-semibold text-[#EAF2FF]">Matched Signatures:</span>
              <span className="font-mono text-[#FFB547]">
                {selected.matched_signatures.length > 0
                  ? selected.matched_signatures.join(', ')
                  : 'None'}
              </span>
            </div>
            <p className="mt-2 leading-relaxed text-[#8293AA]">{selected.analysis_explanation}</p>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Experiment Record?"
        description={`Are you sure you want to permanently remove ${deleteTarget?.experiment_code ?? ''}?`}
        confirmLabel="Delete Record"
        cancelLabel="Cancel"
        onConfirm={handleDeleteOne}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={clearAllOpen}
        title="Reset All Experiment History?"
        description="This permanently removes every saved experiment record from the SQLite database."
        confirmLabel="Reset All History"
        cancelLabel="Keep History"
        onConfirm={handleClearAll}
        onCancel={() => setClearAllOpen(false)}
      />
    </div>
  );
}
