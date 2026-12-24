import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Layers,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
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

const PIE_COLORS = ['#00C8FF', '#3978FF', '#8B5CF6', '#18C98B', '#FFB547', '#FF5263'];

export function OverviewPage({
  analytics,
  loading,
  onNavigate,
  onRunQuickBaseline,
}: OverviewPageProps) {
  const s = analytics?.summary;
  const totalTransforms = s?.total_transformations ?? 0;

  const kpis = [
    {
      label: 'Total Samples Processed',
      value: s ? String(s.total_samples) : '0',
      sub: 'Distinct plain-text inputs',
      accent: 'text-[#00C8FF]',
      Icon: Layers,
    },
    {
      label: 'Total Transformations',
      value: s ? String(s.total_transformations) : '0',
      sub: 'Saved lab executions',
      accent: 'text-[#3978FF]',
      Icon: FlaskConical,
    },
    {
      label: 'Detected (Path 1)',
      value: s ? String(s.detected_samples) : '0',
      sub: `${s?.path1_detection_rate ?? 0}% raw match rate`,
      accent: 'text-[#FF5263]',
      Icon: ShieldAlert,
    },
    {
      label: 'Undetected (Path 1)',
      value: s ? String(s.undetected_samples) : '0',
      sub: `${s?.partial_samples ?? 0} partial · ${s?.unable_samples ?? 0} unable`,
      accent: 'text-[#FFB547]',
      Icon: Activity,
    },
    {
      label: 'Reversibility Success',
      value: `${s?.reversibility_success_rate ?? 0}%`,
      sub: 'Round-trip verified',
      accent: 'text-[#18C98B]',
      Icon: CheckCircle2,
    },
    {
      label: 'Path 2 Recovery Rate',
      value: `${s?.path2_detection_rate ?? 0}%`,
      sub: `Avg ${s?.avg_processing_ms ?? 0} ms`,
      accent: 'text-[#8B5CF6]',
      Icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="glass-panel relative overflow-hidden rounded-2xl p-6 md:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#00C8FF]/10 blur-3xl"
        />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#00C8FF]/30 bg-[#00C8FF]/10 px-3 py-1 font-mono text-xs text-[#00C8FF]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ACADEMIC CYBERSECURITY SANDBOX</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#EAF2FF] md:text-3xl">
              Welcome to the Cybersecurity Research Laboratory
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8293AA] md:text-base">
              Explore encoding, string transformation, signature analysis, and detection behavior
              through controlled cybersecurity experiments.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onRunQuickBaseline}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#00C8FF] to-[#3978FF] px-4 py-2.5 text-sm font-semibold text-[#080D18] shadow-lg shadow-[#00C8FF]/20 transition hover:brightness-110"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Run Guided Baseline Demo
            </button>
            <button
              type="button"
              onClick={() => onNavigate('input')}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#EAF2FF] transition hover:border-[#00C8FF]/45 hover:bg-white/10"
            >
              Open Input Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </motion.section>

      <section aria-label="Laboratory Metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map(({ label, value, sub, accent, Icon }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: idx * 0.04 }}
            className="glass-panel glass-panel-hover rounded-2xl p-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#8293AA]">{label}</p>
                <p className={`mt-2 font-display text-3xl font-bold ${accent}`}>
                  {loading ? '—' : value}
                </p>
                <p className="mt-1 font-mono text-xs text-[#8293AA]">{sub}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#101827]">
                <Icon className={`h-5 w-5 ${accent}`} aria-hidden="true" />
              </div>
            </div>
          </motion.div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="glass-panel rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#EAF2FF]">
                Transformation Distribution
              </h3>
              <p className="text-xs text-[#8293AA]">
                Calculated directly from saved SQLite experiment records
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-[#00C8FF] hover:underline"
            >
              Full Analytics
            </button>
          </div>

          {totalTransforms === 0 ? (
            <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#080D18]/40 p-6 text-center">
              <p className="text-sm font-medium text-[#EAF2FF]">No saved experiments yet</p>
              <p className="mt-1 max-w-sm text-xs text-[#8293AA]">
                Run a transformation in Encoding Lab, Obfuscation Lab, or click &ldquo;Run Guided
                Baseline Demo&rdquo; above to populate real metrics.
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics?.transformation_frequency ?? []}
                    dataKey="count"
                    nameKey="technique"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={3}
                  >
                    {(analytics?.transformation_frequency ?? []).map((entry, idx) => (
                      <Cell key={entry.technique} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101827',
                      border: '1px solid rgba(0,200,255,0.35)',
                      borderRadius: '0.75rem',
                      color: '#EAF2FF',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#EAF2FF]">
                Detection Analytics (Path 1 vs Path 2)
              </h3>
              <p className="text-xs text-[#8293AA]">
                Direct string matching vs decoding-assisted inspection outcomes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('detection')}
              className="text-xs font-medium text-[#00C8FF] hover:underline"
            >
              Open Simulator
            </button>
          </div>

          {totalTransforms === 0 ? (
            <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#080D18]/40 p-6 text-center">
              <p className="text-sm font-medium text-[#EAF2FF]">Awaiting detection records</p>
              <p className="mt-1 max-w-sm text-xs text-[#8293AA]">
                Save an experiment to compare raw detection misses against Path 2 recovery.
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.detection_method_comparison ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(130,147,170,0.15)" />
                  <XAxis dataKey="method" stroke="#8293AA" fontSize={11} />
                  <YAxis stroke="#8293AA" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101827',
                      border: '1px solid rgba(0,200,255,0.35)',
                      borderRadius: '0.75rem',
                      color: '#EAF2FF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="detected" name="Detected" fill="#FF5263" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="partial" name="Partially Matched" fill="#FFB547" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="not_detected" name="Not Detected" fill="#18C98B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="unable" name="Unable to Inspect" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#EAF2FF]">
              Recent Experiments
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-[#00C8FF] hover:underline"
            >
              View All History
            </button>
          </div>
          {analytics && analytics.recent_experiments.length > 0 ? (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="recent-exp-caption"
              className="table-wrapper"
            >
              <table className="lab-table text-left text-xs">
                <caption id="recent-exp-caption" className="visually-hidden">
                  Recent cybersecurity transformation experiments
                </caption>
                <thead>
                  <tr className="text-[#8293AA]">
                    <th scope="col" className="px-3 py-2.5 font-medium">ID</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Sample</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Technique</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Path 1 (Direct)</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Path 2 (Decoded)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {analytics.recent_experiments.map((exp) => (
                    <tr key={exp.id} className="hover:bg-white/[0.03]">
                      <td className="px-3 py-2.5 font-mono text-[#00C8FF]">{exp.experiment_code}</td>
                      <td className="px-3 py-2.5 text-[#EAF2FF]">{exp.sample_name}</td>
                      <td className="px-3 py-2.5 font-mono text-[#8293AA]">{exp.technique}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={exp.path1_status} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={exp.path2_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-[#8293AA]">
              No experiments recorded yet.
            </p>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <h3 className="font-display text-base font-semibold text-[#EAF2FF]">
            Recent Activity Log
          </h3>
          <p className="mt-0.5 text-xs text-[#8293AA]">Chronological audit stream</p>
          <ul className="mt-4 space-y-2.5">
            {analytics && analytics.activity_log.length > 0 ? (
              analytics.activity_log.slice(0, 6).map((log) => (
                <li
                  key={log.id}
                  className="rounded-xl border border-white/10 bg-[#080D18]/65 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-[#00C8FF]">{log.experiment_code}</span>
                    <span className="text-[#8293AA]">{log.processing_ms} ms</span>
                  </div>
                  <p className="mt-1 text-xs text-[#EAF2FF]">{log.action}</p>
                </li>
              ))
            ) : (
              <li className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-[#8293AA]">
                Activity feed will stream as experiments run.
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
