import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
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
import {
  AlertTriangle,
  Database,
  Download,
  Percent,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { useLoans } from '../loans/LoansContext';
import {
  ANALYTICS_BRANCHES,
  BRANCH_PERFORMANCE,
  ORIGINATION_FUNNEL,
  PAR_AGING_BUCKETS,
  PRODUCT_MIX,
  YIELD_CASHFLOW_SERIES,
} from '../../mocks/analyticsData';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/data-display/StatCard';
import { ChartCard } from '../../components/data-display/ChartCard';
import { Card } from '../../components/ui/Card';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { formatPercent } from '../../lib/formatters';
import { cn } from '../../lib/utils';

const PERIOD_OPTIONS = [
  { value: '6m', label: 'Last 6 Months' },
  { value: '12m', label: 'Last 12 Months' },
  { value: 'ytd', label: 'Year to Date (Q1–Q4)' },
];

function MoneyTooltip({ active, payload, label, currency }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-border-default rounded-lg shadow-lg px-3 py-2 text-xs">
      <div className="font-semibold text-ink-primary mb-1">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey ?? entry.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-ink-secondary">
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: entry.color }} />
            {entry.name}
          </span>
          <span className="font-semibold tabular-nums text-ink-primary">
            {currency} {Number(entry.value).toFixed(2)}M
          </span>
        </div>
      ))}
    </div>
  );
}

export function FinancialAnalyticsPage() {
  const { preferences } = useAuth();
  const { loans } = useLoans();

  const [period, setPeriod] = useState('6m');
  const [branch, setBranch] = useState('ALL');

  const yieldData = YIELD_CASHFLOW_SERIES[period] ?? YIELD_CASHFLOW_SERIES['6m'];
  const branchRows = useMemo(
    () =>
      branch === 'ALL'
        ? BRANCH_PERFORMANCE
        : BRANCH_PERFORMANCE.filter((b) => b.branch === branch),
    [branch]
  );

  const productTotal = useMemo(
    () => PRODUCT_MIX.reduce((s, item) => s + item.value, 0),
    []
  );

  const handleExportFactCsv = () => {
    const headers = [
      'loan_no',
      'branch',
      'product',
      'principal',
      'outstanding_principal',
      'annual_rate',
      'days_past_due',
      'dpd_bucket',
      'status',
    ];
    const bucketOf = (dpd) => {
      if (dpd <= 0) return 'Current';
      if (dpd <= 30) return '1-30';
      if (dpd <= 60) return '31-60';
      if (dpd <= 90) return '61-90';
      return '90+';
    };
    const rows = loans.map((l) => [
      l.loanNo,
      `"${l.branch}"`,
      `"${l.productName}"`,
      l.principal,
      l.outstandingPrincipal,
      l.annualRate,
      l.daysPastDue,
      bucketOf(l.daysPastDue),
      l.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vw_fact_loans_snapshot.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Financial Analytics' }]}
        title="Financial Analytics"
        subtitle="Portfolio risk aging, product concentration, branch profitability, and yield intelligence."
        actions={
          <>
            <Select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              options={PERIOD_OPTIONS}
              aria-label="Analytics timeframe"
              className="w-44"
            />
            <Select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              options={ANALYTICS_BRANCHES.map((b) => ({
                value: b,
                label: b === 'ALL' ? 'All Branches' : b,
              }))}
              aria-label="Filter by branch"
              className="w-40"
            />
            <Button variant="primary" iconLeft={Download} onClick={handleExportFactCsv}>
              Export BI CSV
            </Button>
          </>
        }
      />

      {/* Executive Risk & Yield KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="NPL Ratio (90+ DPD)"
          value={formatPercent(0.9, 2)}
          icon={ShieldAlert}
          iconTone="danger"
          trend="-0.3%"
          trendDirection="up"
          caption="Target: < 3.00%"
        />
        <StatCard
          label="PAR 30+ Ratio"
          value={formatPercent(3.8, 1)}
          icon={AlertTriangle}
          iconTone="warning"
          trend="-0.6%"
          trendDirection="up"
          caption={`${preferences.currency} 17.28M exposed`}
        />
        <StatCard
          label="Portfolio Yield (Avg)"
          value={formatPercent(14.32, 2)}
          icon={Percent}
          iconTone="navy"
          trend="+0.4%"
          trendDirection="up"
          caption="Weighted interest yield"
        />
        <StatCard
          label="Collection Efficiency"
          value={formatPercent(94.8, 1)}
          icon={TrendingUp}
          iconTone="success"
          trend="+1.9%"
          trendDirection="up"
          caption="vs prior period"
        />
      </section>

      {/* Row 1: PAR Aging Buckets + Product Mix */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 min-w-0">
          <ChartCard
            title="Portfolio at Risk (PAR) Aging Buckets"
            subtitle={`Outstanding balance grouped by Days Past Due (${preferences.currency} Millions)`}
            className="h-full"
          >
            <div className="w-full h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={PAR_AGING_BUCKETS} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="bucket"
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
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload;
                      return (
                        <div className="bg-white border border-border-default rounded-lg shadow-lg px-3 py-2 text-xs">
                          <div className="font-semibold text-ink-primary">{label}</div>
                          <div className="tabular-nums text-ink-secondary mt-0.5">
                            {preferences.currency} {item.amount.toFixed(2)}M &bull; {item.accounts} loans
                          </div>
                        </div>
                      );
                    }}
                    cursor={{ fill: '#f1f5f9' }}
                  />
                  <Bar dataKey="amount" name="Exposure" radius={[5, 5, 0, 0]} maxBarSize={54}>
                    {PAR_AGING_BUCKETS.map((entry) => (
                      <Cell key={entry.bucket} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="xl:col-span-4 min-w-0">
          <ChartCard
            title="Portfolio Mix by Product"
            subtitle={`Active volume share (${preferences.currency} ${productTotal.toFixed(1)}M)`}
            className="h-full"
            footer={
              <ul className="space-y-2 text-xs">
                {PRODUCT_MIX.map((item) => (
                  <li key={item.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-ink-secondary min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-semibold tabular-nums text-ink-primary shrink-0">
                      {item.value.toFixed(1)}M ({((item.value / productTotal) * 100).toFixed(0)}%)
                    </span>
                  </li>
                ))}
              </ul>
            }
          >
            <div className="relative w-full h-[186px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={PRODUCT_MIX}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {PRODUCT_MIX.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`${preferences.currency} ${Number(val).toFixed(1)}M`, 'Exposure']}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  Total
                </span>
                <span className="text-lg font-bold tabular-nums text-ink-primary">
                  {productTotal.toFixed(0)}M
                </span>
              </div>
            </div>
          </ChartCard>
        </div>
      </section>

      {/* Row 2: Interest Yield Trend + Branch Comparison */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-6 min-w-0">
          <ChartCard
            title="Interest Yield & Fee Revenue"
            subtitle={`Revenue trend in ${preferences.currency} Millions`}
            action={
              <div className="flex items-center gap-3 text-xs font-medium text-ink-secondary">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-navy-900" />
                  Interest
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-navy-300" />
                  Fees
                </span>
              </div>
            }
          >
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={yieldData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v) => `${v}M`} />
                  <Tooltip content={<MoneyTooltip currency={preferences.currency} />} />
                  <Area type="monotone" dataKey="interest" name="Interest Earned" stroke="#0f2240" fill="#0f2240" fillOpacity={0.14} strokeWidth={2} />
                  <Area type="monotone" dataKey="fees" name="Fees & Penalties" stroke="#60a5fa" fill="#93b4e1" fillOpacity={0.22} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="xl:col-span-6 min-w-0">
          <ChartCard
            title="Branch Performance Comparison"
            subtitle={`Disbursed vs. outstanding balance (${preferences.currency} Millions)`}
            action={
              <div className="flex items-center gap-3 text-xs font-medium text-ink-secondary">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-navy-900" />
                  Disbursed
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-navy-300" />
                  Outstanding
                </span>
              </div>
            }
          >
            <div className="w-full h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchRows} margin={{ top: 8, right: 12, left: -12, bottom: 0 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="branch" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v) => `${v}M`} />
                  <Tooltip content={<MoneyTooltip currency={preferences.currency} />} cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="disbursed" name="Disbursed" fill="#0f2240" radius={[4, 4, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="outstanding" name="Outstanding" fill="#93b4e1" radius={[4, 4, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </section>

      {/* Row 3: Origination Conversion Funnel + Power BI Integration Card */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7">
          <ChartCard
            title="Origination Approval Funnel"
            subtitle="End-to-end conversion from submitted applications to disbursed loans"
          >
            <div className="space-y-3.5 pt-1">
              {ORIGINATION_FUNNEL.map((row) => (
                <div key={row.stage} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-primary">{row.stage}</span>
                    <span className="tabular-nums text-ink-secondary">
                      <strong className="text-ink-primary">{row.count}</strong> ({row.conversion.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-surface-subtle border border-border-default overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all duration-300', row.color)}
                      style={{ width: `${row.conversion}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>

        <div className="xl:col-span-5">
          <Card className="h-full bg-navy-950 text-white border-navy-900 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/10 text-xs font-semibold text-navy-300">
                <Database className="w-3.5 h-3.5" />
                <span>Power BI Analytical Layer</span>
              </div>
              <h3 className="text-lg font-semibold leading-snug">
                Connect Power BI Desktop to Masked Star-Schema Views
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                During the MySQL backend phase, LoanSphere exposes read-only views (
                <code className="text-navy-300">vw_fact_loans</code>,{' '}
                <code className="text-navy-300">vw_fact_repayments</code>,{' '}
                <code className="text-navy-300">vw_dim_branches</code>) scoped to a dedicated{' '}
                <code className="text-navy-300">bi_readonly</code> user with PII fields excluded.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                iconLeft={Download}
                onClick={handleExportFactCsv}
              >
                Download Fact CSV Snapshot
              </Button>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
