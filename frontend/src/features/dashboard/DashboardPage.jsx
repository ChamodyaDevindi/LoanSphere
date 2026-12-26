import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock3,
  CreditCard,
  Download,
  Plus,
  Users,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/data-display/StatCard';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { MonthlyTrendsChart } from './MonthlyTrendsChart';
import { LoanStatusChart } from './LoanStatusChart';
import { PendingApprovalsCard } from './PendingApprovalsCard';
import { RecentRepaymentsCard } from './RecentRepaymentsCard';
import { DASHBOARD_KPIS } from '../../mocks/dashboardData';
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../../lib/formatters';

const PERIOD_OPTIONS = [
  { value: '6m', label: 'Last 6 Months' },
  { value: '12m', label: 'Last 12 Months' },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState('6m');
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const {
    totalCustomers,
    activeLoans,
    totalLoanAmount,
    pendingApplications,
    totalRepayments,
    outstandingBalance,
  } = DASHBOARD_KPIS;

  const principalShare = (outstandingBalance.principal / outstandingBalance.value) * 100;
  const interestShare = 100 - principalShare;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Admin Dashboard' }]}
        title="Admin Dashboard"
        subtitle="Portfolio health, credit approval queue, and monthly cashflow performance."
        actions={
          <>
            <Select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              options={PERIOD_OPTIONS}
              aria-label="Chart timeframe"
              className="w-40"
            />
            <Button
              variant="outline"
              iconLeft={Download}
              onClick={() => setExportModalOpen(true)}
            >
              Export Summary
            </Button>
            <Button
              variant="primary"
              iconLeft={Plus}
              onClick={() => navigate('/applications')}
            >
              New Application
            </Button>
          </>
        }
      />

      {/* Row 1: Primary Portfolio KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Customers"
          value={formatNumber(totalCustomers.value)}
          icon={Users}
          iconTone="navy"
          trend={totalCustomers.trend}
          trendDirection={totalCustomers.trendDirection}
          caption={totalCustomers.caption}
        />

        <StatCard
          label="Total Active Loans"
          value={formatNumber(activeLoans.value)}
          icon={CreditCard}
          iconTone="navy"
          badge={
            <span className="px-2 py-0.5 rounded-full bg-status-success-bg text-status-success font-semibold tabular-nums">
              {formatPercent(activeLoans.currentPercent)} Current
            </span>
          }
          caption={`${activeLoans.delinquentCount} Delinquent`}
        />

        <StatCard
          label="Total Loan Amount"
          value={formatCompactCurrency(totalLoanAmount.value)}
          icon={Wallet}
          iconTone="navy"
          trend={totalLoanAmount.trend}
          trendDirection={totalLoanAmount.trendDirection}
          caption={totalLoanAmount.caption}
        />

        <StatCard
          label="Pending Applications"
          value={formatNumber(pendingApplications.value)}
          icon={Clock3}
          iconTone="warning"
          badge={
            <span className="px-2 py-0.5 rounded-full bg-status-warning-bg text-status-warning font-semibold tabular-nums">
              {pendingApplications.highPriorityCount} High Priority
            </span>
          }
          actionLabel="Review"
          actionTo="/approvals"
        />
      </section>

      {/* Row 2: Repayment & Outstanding Balance Highlight Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card padding>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Total Repayments
              </div>
              <div className="mt-1.5 text-[26px] leading-8 font-bold tracking-tight tabular-nums text-ink-primary">
                {formatCompactCurrency(totalRepayments.value)}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-status-success-bg text-status-success text-xs font-semibold tabular-nums">
              {formatPercent(totalRepayments.efficiencyPercent)} Collection Efficiency
            </span>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap justify-between gap-2 text-xs text-ink-muted mb-1.5 tabular-nums">
              <span>Monthly Target: {formatCompactCurrency(totalRepayments.monthlyTarget)}</span>
              <span>
                Collected:{' '}
                <strong className="text-ink-primary">
                  {formatCompactCurrency(totalRepayments.monthlyCollected)}
                </strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-status-neutral-bg overflow-hidden">
              <div
                className="h-full bg-navy-900 rounded-full transition-all duration-300"
                style={{ width: `${totalRepayments.efficiencyPercent}%` }}
              />
            </div>
          </div>
        </Card>

        <Card padding>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Outstanding Loan Balance
              </div>
              <div className="mt-1.5 text-[26px] leading-8 font-bold tracking-tight tabular-nums text-ink-primary">
                {formatCompactCurrency(outstandingBalance.value)}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-status-info-bg text-status-info text-xs font-semibold tabular-nums">
              PAR 30+: {formatPercent(outstandingBalance.par30Percent)}
            </span>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap justify-between gap-2 text-xs text-ink-muted mb-1.5 tabular-nums">
              <span>
                Principal:{' '}
                <strong className="text-ink-primary">
                  {formatCompactCurrency(outstandingBalance.principal)}
                </strong>
              </span>
              <span>
                Accrued Interest:{' '}
                <strong className="text-ink-primary">
                  {formatCompactCurrency(outstandingBalance.interest)}
                </strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-status-neutral-bg overflow-hidden flex">
              <div
                className="h-full bg-navy-700"
                style={{ width: `${principalShare}%` }}
                title={`Principal: ${formatCurrency(outstandingBalance.principal)}`}
              />
              <div
                className="h-full bg-navy-300"
                style={{ width: `${interestShare}%` }}
                title={`Interest: ${formatCurrency(outstandingBalance.interest)}`}
              />
            </div>
          </div>
        </Card>
      </section>

      {/* Row 3: Charts (8 / 4 Split on xl) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 min-w-0">
          <MonthlyTrendsChart period={period} />
        </div>
        <div className="xl:col-span-4 min-w-0">
          <LoanStatusChart />
        </div>
      </section>

      {/* Row 4: Operational Queues */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 min-w-0">
          <PendingApprovalsCard />
        </div>
        <div className="xl:col-span-5 min-w-0">
          <RecentRepaymentsCard />
        </div>
      </section>

      {/* Export Summary Preview Modal (Demonstrates Reusable Modal Component) */}
      <Modal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Export Executive Summary"
        subtitle="Preview of the reusable Modal component before connecting report endpoints."
        footer={
          <>
            <Button variant="outline" onClick={() => setExportModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              iconLeft={Download}
              onClick={() => setExportModalOpen(false)}
            >
              Download Preview (CSV)
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary leading-relaxed">
          In the Reports module phase, this dialog will export a signed PDF or CSV snapshot of the
          selected timeframe (<strong className="text-ink-primary">{period.toUpperCase()}</strong>)
          including KPI totals, PAR aging buckets, and monthly disbursement trends.
        </p>
      </Modal>
    </div>
  );
}
