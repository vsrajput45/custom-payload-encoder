import { ArrowRight, Play } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusBadge } from '../components/StatusBadge';
import type { AnalyticsResponse, NavSection } from '../types/lab';

interface OverviewPageProps {
  analytics: AnalyticsResponse | null;
  loading: boolean;
  onNavigate: (section: NavSection) => void;
  onRunQuickBaseline: () => void;
}

const PIE_COLORS = ['#2F81F7', '#3FB950', '#D29922', '#8B949E', '#F85149', '#6E7681'];

const TOOLTIP_STYLE = {
  backgroundColor: '#161B22',
  border: '1px solid #30363D',
  borderRadius: '6px',
  color: '#E6EDF3',
  fontSize: '12px',
};

export function OverviewPage({
  analytics,
  loading,
  onNavigate,
  onRunQuickBaseline,
}: OverviewPageProps) {
  const s = analytics?.summary;
  const totalTransforms = s?.total_transformations ?? 0;

  const metrics = [
    {
      label: 'Samples Processed',
      value: s ? String(s.total_samples) : '0',
      sub: 'Distinct text inputs',
    },
    {
      label: 'Saved Transformations',
      value: s ? String(s.total_transformations) : '0',
      sub: 'Recorded runs',
    },
    {
      label: 'Detected (Path 1)',
      value: s ? String(s.detected_samples) : '0',
      sub: `${s?.path1_detection_rate ?? 0}% direct match rate`,
    },
    {
      label: 'Not Matched (Path 1)',
      value: s ? String(s.undetected_samples) : '0',
      sub: `${s?.partial_samples ?? 0} partial · ${s?.unable_samples ?? 0} unable`,
    },
    {
      label: 'Reversibility Rate',
      value: `${s?.reversibility_success_rate ?? 0}%`,
      sub: 'Round-trip verified',
    },
    {
      label: 'Path 2 Detection Rate',
      value: `${s?.path2_detection_rate ?? 0}%`,
      sub: `Avg ${s?.avg_processing_ms ?? 0} ms`,
    },
  ];

  return (
    <div className="space-y-4">
      <section className="workbench-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#E6EDF3]">Lab Metrics &amp; Overview</h2>
            <p className="text-[12px] text-[#8B949E]">
              Summary of saved encoding runs, string transformations, and simulated two-path checks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRunQuickBaseline}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 text-[12px] font-medium text-white hover:bg-[#388BFD]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Run Guided Demo
            </button>
            <button
              type="button"
              onClick={() => onNavigate('input')}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
            >
              Payload Input
              <ArrowRight className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section aria-label="Lab Metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {metrics.map(({ label, value, sub }) => (
          <div key={label} className="workbench-panel p-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B949E]">{label}</p>
            <p className="mt-1.5 font-mono text-[20px] font-semibold text-[#E6EDF3]">
              {loading ? '—' : value}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#8B949E]">{sub}</p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="workbench-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-[#E6EDF3]">
                Transformation Distribution
              </h3>
              <p className="text-[12px] text-[#8B949E]">
                Aggregated from saved SQLite records
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-[12px] font-medium text-[#2F81F7] hover:underline"
            >
              All Charts
            </button>
          </div>

          {totalTransforms === 0 ? (
            <p className="py-8 text-[13px] text-[#8B949E]">
              No saved experiments yet. Run a transformation or use Run Guided Demo above.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics?.transformation_frequency ?? []}
                    dataKey="count"
                    nameKey="technique"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={2}
                  >
                    {(analytics?.transformation_frequency ?? []).map((entry, idx) => (
                      <Cell key={entry.technique} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="workbench-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-[#E6EDF3]">
                Simulated Detection (Path 1 vs Path 2)
              </h3>
              <p className="text-[12px] text-[#8B949E]">
                Direct string check compared with decoding-assisted inspection
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('detection')}
              className="text-[12px] font-medium text-[#2F81F7] hover:underline"
            >
              Open Simulator
            </button>
          </div>

          {totalTransforms === 0 ? (
            <p className="py-8 text-[13px] text-[#8B949E]">
              No detection records saved yet.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.detection_method_comparison ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30363D" />
                  <XAxis dataKey="method" stroke="#8B949E" fontSize={11} />
                  <YAxis stroke="#8B949E" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="detected" name="Detected" fill="#F85149" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="partial" name="Partially Matched" fill="#D29922" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="not_detected" name="Not Detected" fill="#3FB950" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="unable" name="Unable to Inspect" fill="#8B949E" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="workbench-panel p-4 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[#E6EDF3]">Recent Experiments</h3>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-[12px] font-medium text-[#2F81F7] hover:underline"
            >
              View All
            </button>
          </div>
          {analytics && analytics.recent_experiments.length > 0 ? (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="recent-exp-caption"
              className="table-wrapper rounded-[6px] border border-[#30363D]"
            >
              <table className="lab-table text-left text-[12px]">
                <caption id="recent-exp-caption" className="visually-hidden">
                  Recent transformation experiments
                </caption>
                <thead>
                  <tr className="text-[11px] uppercase tracking-wider text-[#8B949E]">
                    <th scope="col" className="h-9 px-3 font-medium">ID</th>
                    <th scope="col" className="h-9 px-3 font-medium">Sample</th>
                    <th scope="col" className="h-9 px-3 font-medium">Technique</th>
                    <th scope="col" className="h-9 px-3 font-medium">Path 1</th>
                    <th scope="col" className="h-9 px-3 font-medium">Path 2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D]">
                  {analytics.recent_experiments.map((exp) => (
                    <tr key={exp.id} className="h-9 hover:bg-[#1C2128]">
                      <td className="px-3 font-mono text-[#E6EDF3]">{exp.experiment_code}</td>
                      <td className="px-3 text-[#E6EDF3]">{exp.sample_name}</td>
                      <td className="px-3 font-mono text-[#8B949E]">{exp.technique}</td>
                      <td className="px-3">
                        <StatusBadge status={exp.path1_status} />
                      </td>
                      <td className="px-3">
                        <StatusBadge status={exp.path2_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-4 text-[13px] text-[#8B949E]">No experiments recorded yet.</p>
          )}
        </div>

        <div className="workbench-panel p-4">
          <h3 className="text-[14px] font-semibold text-[#E6EDF3]">Recent Activity</h3>
          <p className="mt-0.5 text-[12px] text-[#8B949E]">Latest saved actions</p>
          <ul className="mt-3 space-y-2">
            {analytics && analytics.activity_log.length > 0 ? (
              analytics.activity_log.slice(0, 6).map((log) => (
                <li
                  key={log.id}
                  className="rounded-[6px] border border-[#30363D] bg-[#010409] px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-[#E6EDF3]">{log.experiment_code}</span>
                    <span className="text-[#8B949E]">{log.processing_ms} ms</span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#8B949E]">{log.action}</p>
                </li>
              ))
            ) : (
              <li className="text-[13px] text-[#8B949E]">No activity recorded yet.</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
