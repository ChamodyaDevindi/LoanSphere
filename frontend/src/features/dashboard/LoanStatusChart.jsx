import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartCard } from '../../components/data-display/ChartCard';
import { LOAN_STATUS_DISTRIBUTION } from '../../mocks/dashboardData';
import { formatNumber } from '../../lib/formatters';

function StatusTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  return (
    <div className="bg-white border border-border-default rounded-lg shadow-lg px-3 py-2 text-xs">
      <div className="font-semibold text-ink-primary">{item.name}</div>
      <div className="text-ink-secondary tabular-nums mt-0.5">
        {formatNumber(item.value)} accounts
      </div>
    </div>
  );
}

export function LoanStatusChart() {
  const total = LOAN_STATUS_DISTRIBUTION.reduce((sum, item) => sum + item.value, 0);

  return (
    <ChartCard
      title="Loan Status Chart"
      subtitle="Portfolio count across lifecycle states"
      className="h-full"
      footer={
        <ul className="space-y-2 text-xs">
          {LOAN_STATUS_DISTRIBUTION.map((item) => {
            const pct = ((item.value / total) * 100).toFixed(1);
            return (
              <li key={item.key} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-ink-secondary min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-semibold tabular-nums text-ink-primary shrink-0">
                  {formatNumber(item.value)} ({pct}%)
                </span>
              </li>
            );
          })}
        </ul>
      }
    >
      <div className="relative w-full h-[196px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={LOAN_STATUS_DISTRIBUTION}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={82}
              paddingAngle={2}
              strokeWidth={0}
            >
              {LOAN_STATUS_DISTRIBUTION.map((entry) => (
                <Cell key={entry.key} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<StatusTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Total
          </span>
          <span className="text-xl font-bold tabular-nums text-ink-primary">
            {formatNumber(total)}
          </span>
        </div>
      </div>
    </ChartCard>
  );
}
