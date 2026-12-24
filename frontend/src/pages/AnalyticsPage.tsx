import { BarChart3, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalyticsResponse } from '../types/lab';

interface AnalyticsPageProps {
  analytics: AnalyticsResponse | null;
  onRefresh: () => void;
}

const TOOLTIP_STYLE = {
  backgroundColor: '#101827',
  border: '1px solid rgba(0,200,255,0.35)',
  borderRadius: '0.75rem',
  color: '#EAF2FF',
  fontSize: '12px',
};

const COLORS = ['#00C8FF', '#3978FF', '#8B5CF6', '#18C98B', '#FFB547', '#FF5263'];

export function AnalyticsPage({ analytics, onRefresh }: AnalyticsPageProps) {
  const hasData = (analytics?.summary.total_transformations ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3978FF]/15 text-[#3978FF]">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#EAF2FF]">
              Interactive Research Analytics
            </h2>
            <p className="text-xs text-[#8293AA]">
              Every metric is dynamically aggregated from actual SQLite experiment records via pandas.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#EAF2FF] hover:border-[#00C8FF]/45"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Recalculate Metrics
        </button>
      </div>

      {!hasData ? (
        <div className="glass-panel rounded-2xl p-12 text-center">
          <p className="font-display text-lg font-semibold text-[#EAF2FF]">
            No Stored Experiments Yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#8293AA]">
            This platform never renders fabricated analytics. Save one or more transformations from the
            Encoding Lab, Obfuscation Lab, or Overview Guided Demo to inspect real charts here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="glass-panel rounded-2xl p-5">
            <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
              Detection Results by Technique (Path 1)
            </h3>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.by_technique ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(130,147,170,0.15)" />
                  <XAxis dataKey="technique" stroke="#8293AA" fontSize={11} />
                  <YAxis stroke="#8293AA" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="detected" stackId="a" name="Detected" fill="#FF5263" />
                  <Bar dataKey="partially_matched" stackId="a" name="Partial" fill="#FFB547" />
                  <Bar dataKey="not_detected" stackId="a" name="Not Detected" fill="#18C98B" />
                  <Bar dataKey="unable" stackId="a" name="Unable" fill="#8B5CF6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
              Detection Method Comparison (Path 1 vs Path 2)
            </h3>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.detection_method_comparison ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(130,147,170,0.15)" />
                  <XAxis dataKey="method" stroke="#8293AA" fontSize={11} />
                  <YAxis stroke="#8293AA" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="detected" name="Detected" fill="#FF5263" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="not_detected" name="Not Detected" fill="#18C98B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="unable" name="Unable" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
              Original vs. Transformed Length (Chars)
            </h3>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.length_comparison ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(130,147,170,0.15)" />
                  <XAxis dataKey="experiment_code" stroke="#8293AA" fontSize={10} />
                  <YAxis stroke="#8293AA" fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="original_length" name="Original Chars" fill="#3978FF" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="transformed_length" name="Transformed Chars" fill="#00C8FF" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h3 className="font-display text-sm font-semibold text-[#EAF2FF]">
              Transformation Frequency &amp; Reversibility
            </h3>
            <div className="mt-4 grid h-64 grid-cols-1 gap-2 sm:grid-cols-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics?.transformation_frequency ?? []}
                    dataKey="count"
                    nameKey="technique"
                    cx="50%"
                    cy="50%"
                    outerRadius={74}
                    innerRadius={40}
                  >
                    {(analytics?.transformation_frequency ?? []).map((entry, idx) => (
                      <Cell key={entry.technique} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>

              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics?.length_comparison ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(130,147,170,0.15)" />
                  <XAxis dataKey="technique" stroke="#8293AA" fontSize={10} />
                  <YAxis stroke="#8293AA" fontSize={10} unit="ms" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Line
                    type="monotone"
                    dataKey="processing_ms"
                    name="Latency (ms)"
                    stroke="#18C98B"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
