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
      onNotify('error', 'Load failed', err instanceof Error ? err.message : 'Unable to fetch history');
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
      onNotify('info', 'Experiment deleted', `Removed ${deleteTarget.experiment_code}.`);
      setDeleteTarget(null);
      await loadExperiments();
      onExperimentsChanged();
    } catch (err) {
      onNotify('error', 'Delete failed', err instanceof Error ? err.message : 'Request failed');
    }
  };

  const handleClearAll = async () => {
    try {
      const res = await labApi.clearExperiments();
      setClearAllOpen(false);
      setSelected(null);
      await loadExperiments();
      onExperimentsChanged();
      onNotify('info', 'History cleared', `Deleted ${res.deleted_count} record(s).`);
    } catch (err) {
      onNotify('error', 'Clear failed', err instanceof Error ? err.message : 'Request failed');
    }
  };

  const uniqueTechniques = Array.from(new Set(experiments.map((e) => e.technique)));

  return (
    <div className="space-y-4">
      <section className="workbench-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#30363D] pb-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#E6EDF3]">Saved Experiments</h2>
            <p className="text-[12px] text-[#8B949E]">
              Search, filter, inspect saved runs, or export CSV and PDF comparison reports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={labApi.getCsvDownloadUrl({
                search: search || undefined,
                technique: techniqueFilter,
                status: statusFilter,
              })}
              download="payload_lab_experiments.csv"
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 text-[12px] font-medium text-white hover:bg-[#388BFD]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </a>

            {experiments.length > 0 && (
              <button
                type="button"
                onClick={() => setClearAllOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#F85149] hover:bg-[#30363D]/70"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Reset History
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B949E]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search experiment history"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, sample, or text..."
              className="h-8 w-56 rounded-[6px] border border-[#30363D] bg-[#010409] pl-8 pr-2.5 text-[12px] text-[#E6EDF3] placeholder-[#8B949E]/60"
            />
          </div>

          <select
            aria-label="Filter by technique"
            value={techniqueFilter}
            onChange={(e) => setTechniqueFilter(e.target.value)}
            className="h-8 rounded-[6px] border border-[#30363D] bg-[#010409] px-2.5 text-[12px] text-[#E6EDF3]"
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
            className="h-8 rounded-[6px] border border-[#30363D] bg-[#010409] px-2.5 text-[12px] text-[#E6EDF3]"
          >
            <option value="all">All Statuses</option>
            <option value="DETECTED">DETECTED</option>
            <option value="NOT DETECTED">NOT DETECTED</option>
            <option value="PARTIALLY MATCHED">PARTIALLY MATCHED</option>
            <option value="UNABLE TO INSPECT">UNABLE TO INSPECT</option>
          </select>

          <span className="ml-auto font-mono text-[11px] text-[#8B949E]">
            {experiments.length} record(s)
          </span>
        </div>

        <div className="mt-4">
          {experiments.length === 0 ? (
            <p className="py-6 text-[13px] text-[#8B949E]">
              No saved experiments match the current filter.
            </p>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="exp-history-caption"
              className="table-wrapper rounded-[6px] border border-[#30363D]"
            >
              <table className="lab-table text-left text-[12px]">
                <caption id="exp-history-caption" className="visually-hidden">
                  Saved experiment records
                </caption>
                <thead>
                  <tr className="text-[11px] uppercase tracking-wider text-[#8B949E]">
                    <th scope="col" className="h-9 px-3 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('created_at')}
                        className="inline-flex items-center gap-1 uppercase hover:text-[#E6EDF3]"
                      >
                        Experiment ID
                        <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="h-9 px-3 font-medium">Sample</th>
                    <th scope="col" className="h-9 px-3 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('technique')}
                        className="inline-flex items-center gap-1 uppercase hover:text-[#E6EDF3]"
                      >
                        Technique
                        <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="h-9 px-3 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort('transformed_length')}
                        className="inline-flex items-center gap-1 uppercase hover:text-[#E6EDF3]"
                      >
                        Size
                        <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="h-9 px-3 font-medium">Path 1</th>
                    <th scope="col" className="h-9 px-3 font-medium">Path 2</th>
                    <th scope="col" className="h-9 px-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D]">
                  {experiments.map((exp) => {
                    const isSel = selected?.id === exp.id;
                    return (
                      <tr
                        key={exp.id}
                        className={`h-9 ${isSel ? 'bg-[#2F81F7]/10' : 'hover:bg-[#1C2128]'}`}
                      >
                        <td className="px-3 font-mono text-[#E6EDF3]">{exp.experiment_code}</td>
                        <td className="px-3 text-[#E6EDF3]">{exp.sample_name}</td>
                        <td className="px-3 font-mono text-[#8B949E]">{exp.technique}</td>
                        <td className="px-3 font-mono text-[#E6EDF3]">
                          {exp.original_length} -&gt; {exp.transformed_length}
                        </td>
                        <td className="px-3">
                          <StatusBadge status={exp.path1_status} />
                        </td>
                        <td className="px-3">
                          <StatusBadge status={exp.path2_status} />
                        </td>
                        <td className="px-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelected(exp)}
                              aria-label={`Inspect ${exp.experiment_code}`}
                              className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#30363D] bg-[#21262D] px-2 text-[11px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
                            >
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              View
                            </button>
                            <a
                              href={labApi.getPdfDownloadUrl(exp.id)}
                              download={`${exp.experiment_code}_report.pdf`}
                              aria-label={`Download PDF report for ${exp.experiment_code}`}
                              className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#30363D] bg-[#21262D] px-2 text-[11px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
                            >
                              <FileDown className="h-3 w-3 text-[#2F81F7]" aria-hidden="true" />
                              PDF
                            </a>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(exp)}
                              aria-label={`Delete ${exp.experiment_code}`}
                              className="inline-flex h-7 items-center rounded-[6px] border border-[#30363D] bg-[#21262D] px-2 text-[11px] text-[#F85149] hover:bg-[#30363D]/70"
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
      </section>

      {selected && (
        <section className="workbench-panel space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#30363D] pb-3">
            <div>
              <h3 className="text-[15px] font-semibold text-[#E6EDF3]">
                Experiment Detail · {selected.experiment_code}
              </h3>
              <p className="mt-0.5 font-mono text-[11px] text-[#8B949E]">
                {selected.created_at} · {selected.technique} · {selected.processing_ms} ms
              </p>
            </div>
            <a
              href={labApi.getPdfDownloadUrl(selected.id)}
              download={`${selected.experiment_code}_report.pdf`}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 text-[12px] font-medium text-white hover:bg-[#388BFD]"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              Download PDF Report
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <CodePanel
              title="Original Sample"
              badge={`${selected.original_length} CHARS · ${selected.original_bytes} B`}
              code={selected.original_text}
              onCopySuccess={() => onNotify('success', 'Copied', 'Original sample copied.')}
            />
            <CodePanel
              title="Transformed Representation"
              badge={`${selected.transformed_length} CHARS · ${selected.transformed_bytes} B`}
              code={selected.transformed_text}
              onCopySuccess={() => onNotify('success', 'Copied', 'Transformed output copied.')}
            />
          </div>

          <div className="rounded-[6px] border border-[#30363D] bg-[#010409] p-3 text-[12px]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium text-[#E6EDF3]">Reversibility:</span>
              <StatusBadge status={selected.reversibility_verified ? 'VERIFIED' : 'FAILED'} />
              <span className="font-medium text-[#E6EDF3]">Matched Signatures:</span>
              <span className="font-mono text-[#E6EDF3]">
                {selected.matched_signatures.length > 0
                  ? selected.matched_signatures.join(', ')
                  : 'None'}
              </span>
            </div>
            <p className="mt-2 leading-relaxed text-[#8B949E]">{selected.analysis_explanation}</p>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete experiment record?"
        description={`Remove ${deleteTarget?.experiment_code ?? ''} permanently from the local SQLite database?`}
        confirmLabel="Delete Record"
        cancelLabel="Cancel"
        onConfirm={handleDeleteOne}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={clearAllOpen}
        title="Reset all experiment history?"
        description="This deletes every saved experiment record from the SQLite database."
        confirmLabel="Reset History"
        cancelLabel="Keep Records"
        onConfirm={handleClearAll}
        onCancel={() => setClearAllOpen(false)}
      />
    </div>
  );
}
