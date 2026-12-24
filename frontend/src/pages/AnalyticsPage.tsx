import { RefreshCw } from 'lucide-react';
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
  backgroundColor: '#161B22',
  border: '1px solid #30363D',
  borderRadius: '6px',
  color: '#E6EDF3',
  fontSize: '12px',
};

const COLORS = ['#2F81F7', '#3FB950', '#D29922', '#8B949E', '#F85149', '#6E7681'];

export function AnalyticsPage({ analytics, onRefresh }: AnalyticsPageProps) {
  const hasData = (analytics?.summary.total_transformations ?? 0) > 0;

  return (
    <div className="space-y-4">
      <section className="workbench-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#E6EDF3]">Metrics &amp; Charts</h2>
            <p className="text-[12px] text-[#8B949E]">
              Metrics calculated directly from saved SQLite experiment records using pandas.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
            Recalculate
          </button>
        </div>
      </section>

      {!hasData ? (
        <div className="workbench-panel p-4">
          <p className="text-[13px] text-[#8B949E]">
            No saved experiments yet. Run and save a transformation in Encoding Lab or Obfuscation Lab to populate charts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="workbench-panel p-4">
            <h3 className="text-[14px] font-semibold text-[#E6EDF3]">
              Detection Results by Technique (Path 1)
            </h3>
            <div className="mt-3 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.by_technique ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30363D" />
                  <XAxis dataKey="technique" stroke="#8B949E" fontSize={11} />
                  <YAxis stroke="#8B949E" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="detected" stackId="a" name="Detected" fill="#F85149" />
                  <Bar dataKey="partially_matched" stackId="a" name="Partial" fill="#D29922" />
                  <Bar dataKey="not_detected" stackId="a" name="Not Detected" fill="#3FB950" />
                  <Bar dataKey="unable" stackId="a" name="Unable" fill="#8B949E" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="workbench-panel p-4">
            <h3 className="text-[14px] font-semibold text-[#E6EDF3]">
              Detection Method Comparison (Path 1 vs Path 2)
            </h3>
            <div className="mt-3 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.detection_method_comparison ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30363D" />
                  <XAxis dataKey="method" stroke="#8B949E" fontSize={11} />
                  <YAxis stroke="#8B949E" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="detected" name="Detected" fill="#F85149" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="not_detected" name="Not Detected" fill="#3FB950" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="unable" name="Unable" fill="#8B949E" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="workbench-panel p-4">
            <h3 className="text-[14px] font-semibold text-[#E6EDF3]">
              Original vs. Transformed Length (Chars)
            </h3>
            <div className="mt-3 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.length_comparison ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30363D" />
                  <XAxis dataKey="experiment_code" stroke="#8B949E" fontSize={10} />
                  <YAxis stroke="#8B949E" fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="original_length" name="Original Chars" fill="#8B949E" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="transformed_length" name="Transformed Chars" fill="#2F81F7" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="workbench-panel p-4">
            <h3 className="text-[14px] font-semibold text-[#E6EDF3]">
              Technique Distribution &amp; Processing Latency
            </h3>
            <div className="mt-3 grid h-64 grid-cols-1 gap-2 sm:grid-cols-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics?.transformation_frequency ?? []}
                    dataKey="count"
                    nameKey="technique"
                    cx="50%"
                    cy="50%"
                    outerRadius={72}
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#30363D" />
                  <XAxis dataKey="technique" stroke="#8B949E" fontSize={10} />
                  <YAxis stroke="#8B949E" fontSize={10} unit="ms" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Line
                    type="monotone"
                    dataKey="processing_ms"
                    name="Latency (ms)"
                    stroke="#2F81F7"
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
