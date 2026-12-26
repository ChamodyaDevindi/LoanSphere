import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCard } from '../../components/data-display/ChartCard';
import { MONTHLY_LOAN_TRENDS } from '../../mocks/dashboardData';

function TrendsTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-border-default rounded-lg shadow-lg px-3 py-2 text-xs">
      <div className="font-semibold text-ink-primary mb-1">{label} 2026</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-ink-secondary">
            <span
              className="w-2 h-2 rounded-sm"
              style={{ backgroundColor: entry.color }}
              aria-hidden="true"
            />
            {entry.name}
          </span>
          <span className="font-semibold tabular-nums text-ink-primary">
            LKR {entry.value.toFixed(1)}M
          </span>
        </div>
      ))}
    </div>
  );
}

export function MonthlyTrendsChart({ period = '6m' }) {
  const data = MONTHLY_LOAN_TRENDS[period] ?? MONTHLY_LOAN_TRENDS['6m'];

  return (
    <ChartCard
      title="Monthly Loan Trends"
      subtitle="Disbursed loan volume vs. repayments collected (LKR Millions)"
      action={
        <div className="flex items-center gap-4 text-xs font-medium text-ink-secondary">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-navy-900" aria-hidden="true" />
            Disbursed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-navy-300" aria-hidden="true" />
            Repayments
          </span>
        </div>
      }
      className="h-full"
    >
      <div className="w-full h-[270px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#64748b' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#64748b' }}
              tickFormatter={(v) => `${v}M`}
            />
            <Tooltip content={<TrendsTooltip />} cursor={{ fill: '#f1f5f9' }} />
            <Bar
              dataKey="disbursed"
              name="Disbursed"
              fill="#0f2240"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              dataKey="repayments"
              name="Repayments"
              fill="#93b4e1"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
