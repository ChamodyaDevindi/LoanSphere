import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Percent,
  Search,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useLoans } from './LoansContext';
import { useApplications } from '../applications/ApplicationsContext';
import { useAuth } from '../../app/AuthProvider';
import { LOAN_PRODUCTS } from '../../mocks/loansData';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/data-display/StatCard';
import { DataTable } from '../../components/data-display/DataTable';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
} from '../../lib/formatters';
import { cn } from '../../lib/utils';

const STATUS_TABS = [
  { id: 'ALL', label: 'All Loans' },
  { id: 'ACTIVE', label: 'Active' },
  { id: 'DELINQUENT', label: 'Delinquent' },
  { id: 'CLOSED', label: 'Closed' },
];

function getDpdBadge(dpd) {
  if (!dpd || dpd <= 0) {
    return { label: 'Current', className: 'bg-status-success-bg text-status-success' };
  }
  if (dpd <= 30) {
    return { label: `${dpd}d (1–30)`, className: 'bg-status-warning-bg text-status-warning' };
  }
  if (dpd <= 60) {
    return { label: `${dpd}d (31–60)`, className: 'bg-status-danger-bg text-status-danger' };
  }
  return { label: `${dpd}d (60+)`, className: 'bg-red-100 text-red-800' };
}

export function ActiveLoansPage() {
  const navigate = useNavigate();
  const { loans, disbursedAppIds, disburseApplication } = useLoans();
  const { applications } = useApplications();
  const { user, preferences } = useAuth();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [productFilter, setProductFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [scheduleLoanNo, setScheduleLoanNo] = useState(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const readyToDisburse = useMemo(
    () =>
      applications.filter(
        (app) => app.status === 'APPROVED' && !disbursedAppIds.has(app.id)
      ),
    [applications, disbursedAppIds]
  );

  const scheduleLoan = useMemo(
    () => loans.find((l) => l.loanNo === scheduleLoanNo) ?? null,
    [loans, scheduleLoanNo]
  );

  const metrics = useMemo(() => {
    const openLoans = loans.filter((l) => l.status !== 'CLOSED');
    const totalOutstanding = openLoans.reduce((s, l) => s + l.totalOutstanding, 0);
    const delinquentCount = openLoans.filter((l) => l.status === 'DELINQUENT').length;
    const weightedRateNumerator = openLoans.reduce(
      (s, l) => s + l.outstandingPrincipal * l.annualRate,
      0
    );
    const weightedDenom = openLoans.reduce((s, l) => s + l.outstandingPrincipal, 0);
    const avgRate = weightedDenom > 0 ? weightedRateNumerator / weightedDenom : 0;

    return {
      activeCount: openLoans.length,
      totalOutstanding,
      delinquentCount,
      avgRate,
    };
  }, [loans]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loans.filter((l) => {
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (productFilter !== 'ALL' && l.productCode !== productFilter) return false;
      if (!q) return true;
      return (
        l.loanNo.toLowerCase().includes(q) ||
        l.customerName.toLowerCase().includes(q) ||
        l.customerNo.toLowerCase().includes(q) ||
        l.productName.toLowerCase().includes(q)
      );
    });
  }, [loans, statusFilter, productFilter, search]);

  const handleDisburse = (app) => {
    setError('');
    try {
      const created = disburseApplication(app, user);
      setToast(
        `Disbursed ${created.loanNo} for ${created.customerName} with ${created.tenureMonths} reconciled installments.`
      );
      setTimeout(() => setToast(''), 4000);
    } catch (err) {
      setError(err.message);
    }
  };

  const principalSum = useMemo(() => {
    if (!scheduleLoan) return 0;
    const raw = scheduleLoan.schedules.reduce((s, r) => s + r.principalDue, 0);
    return Math.round((raw + Number.EPSILON) * 100) / 100;
  }, [scheduleLoan]);

  const isReconciled =
    scheduleLoan && Math.abs(principalSum - scheduleLoan.principal) < 0.01;

  const columns = [
    {
      key: 'loanNo',
      label: 'Loan Account',
      render: (row) => (
        <div>
          <div className="font-semibold tabular-nums text-navy-900">{row.loanNo}</div>
          <div className="text-xs text-ink-muted">{formatDate(row.disbursedDate)}</div>
        </div>
      ),
    },
    {
      key: 'customerName',
      label: 'Borrower',
      render: (row) => (
        <div>
          <Link
            to={`/customers/${row.customerId}`}
            className="font-medium text-ink-primary hover:text-navy-700 hover:underline whitespace-nowrap"
          >
            {row.customerName}
          </Link>
          <div className="text-xs text-ink-muted tabular-nums">{row.customerNo}</div>
        </div>
      ),
    },
    {
      key: 'productName',
      label: 'Product & Rate',
      render: (row) => (
        <div>
          <div className="text-sm text-ink-primary whitespace-nowrap">{row.productName}</div>
          <div className="text-xs text-ink-muted tabular-nums">
            {row.annualRate.toFixed(2)}% &bull; {row.paidCount}/{row.tenureMonths} paid
          </div>
        </div>
      ),
    },
    {
      key: 'principal',
      label: 'Disbursed',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums text-ink-secondary whitespace-nowrap">
          {formatCurrency(row.principal, preferences.currency)}
        </span>
      ),
    },
    {
      key: 'totalOutstanding',
      label: 'Outstanding',
      align: 'right',
      render: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-semibold tabular-nums text-ink-primary">
            {formatCurrency(row.totalOutstanding, preferences.currency)}
          </div>
          {row.outstandingPenalty > 0 && (
            <div className="text-[11px] font-medium text-status-danger tabular-nums">
              Incl. {formatCurrency(row.outstandingPenalty, preferences.currency)} penalty
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'nextDueDate',
      label: 'Next Due',
      render: (row) => (
        <span className="text-xs text-ink-secondary whitespace-nowrap">
          {row.nextDueDate ? formatDate(row.nextDueDate) : 'Settled'}
        </span>
      ),
    },
    {
      key: 'daysPastDue',
      label: 'DPD Aging',
      align: 'center',
      render: (row) => {
        const badge = getDpdBadge(row.daysPastDue);
        return (
          <span
            className={cn(
              'inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums whitespace-nowrap',
              badge.className
            )}
          >
            {badge.label}
          </span>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} showDot />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            iconLeft={CalendarClock}
            onClick={() => setScheduleLoanNo(row.loanNo)}
          >
            Schedule
          </Button>
          {row.status !== 'CLOSED' && (
            <Button
              size="sm"
              variant="secondary"
              iconLeft={Banknote}
              onClick={() => navigate(`/repayments?loan=${row.loanNo}`)}
            >
              Pay
            </Button>
          )}
        </div>
      ),
    },
  ];

  const scheduleColumns = [
    {
      key: 'installmentNo',
      label: '#',
      align: 'center',
      render: (r) => <span className="font-semibold tabular-nums text-navy-900">{r.installmentNo}</span>,
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      render: (r) => <span className="whitespace-nowrap">{formatDate(r.dueDate)}</span>,
    },
    {
      key: 'openingBalance',
      label: 'Opening Bal',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums text-ink-secondary whitespace-nowrap">
          {formatCurrency(r.openingBalance, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'principalDue',
      label: 'Principal Due',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums font-medium whitespace-nowrap">
          {formatCurrency(r.principalDue, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'interestDue',
      label: 'Interest Due',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums whitespace-nowrap">
          {formatCurrency(r.interestDue, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'penaltyDue',
      label: 'Penalty',
      align: 'right',
      render: (r) => (
        <span
          className={cn(
            'tabular-nums whitespace-nowrap',
            r.penaltyDue > 0 ? 'text-status-danger font-semibold' : 'text-ink-muted'
          )}
        >
          {r.penaltyDue > 0
            ? formatCurrency(r.penaltyDue, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : '—'}
        </span>
      ),
    },
    {
      key: 'paidTotal',
      label: 'Paid',
      align: 'right',
      render: (r) => {
        const total = r.principalPaid + r.interestPaid + r.penaltyPaid;
        return (
          <span
            className={cn(
              'tabular-nums font-semibold whitespace-nowrap',
              total > 0 ? 'text-status-success' : 'text-ink-muted'
            )}
          >
            {total > 0
              ? formatCurrency(total, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : '—'}
          </span>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Lending', to: '/loans' }, { label: 'Active Loans' }]}
        title="Active Loans"
        subtitle="Loan servicing portfolio, DPD aging monitors, disbursement, and exact amortization schedules."
        actions={
          <Button
            variant="primary"
            iconLeft={Banknote}
            onClick={() => navigate('/repayments')}
          >
            Record Repayment
          </Button>
        }
      />

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-status-success-bg border border-emerald-200 text-sm font-medium text-status-success"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-status-danger-bg border border-red-200 text-sm font-medium text-status-danger"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Portfolio KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Active Portfolio"
          value={formatNumber(metrics.activeCount)}
          icon={CreditCard}
          iconTone="navy"
          caption={`${loans.filter((l) => l.status === 'CLOSED').length} closed loans`}
        />
        <StatCard
          label="Total Outstanding"
          value={formatCompactCurrency(metrics.totalOutstanding, preferences.currency)}
          icon={Wallet}
          iconTone="navy"
          caption="Principal + interest + fees"
        />
        <StatCard
          label="Delinquent Accounts"
          value={formatNumber(metrics.delinquentCount)}
          icon={AlertTriangle}
          iconTone={metrics.delinquentCount > 0 ? 'danger' : 'success'}
          caption="Accounts with DPD > 0"
        />
        <StatCard
          label="Weighted Avg Rate"
          value={formatPercent(metrics.avgRate, 2)}
          icon={Percent}
          iconTone="info"
          caption="By outstanding principal"
        />
      </section>

      {/* Approved & Ready to Disburse */}
      {readyToDisburse.length > 0 && (
        <Card className="border-navy-200 bg-navy-50/60 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-navy-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-navy-700" />
              <span className="text-sm font-semibold text-navy-900">
                Approved Applications Ready for Disbursement ({readyToDisburse.length})
              </span>
            </div>
            <span className="text-xs text-ink-muted hidden sm:inline">
              Generates exact reconciled amortization schedule atomically
            </span>
          </div>
          <ul className="divide-y divide-navy-100">
            {readyToDisburse.map((app) => (
              <li
                key={app.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold tabular-nums text-navy-900">{app.id}</span>
                    <span className="font-medium text-ink-primary">{app.customerName}</span>
                    <span className="text-xs text-ink-muted">&bull; {app.productName}</span>
                  </div>
                  <div className="text-xs text-ink-secondary tabular-nums mt-0.5">
                    {formatCurrency(app.requestedAmount, preferences.currency)} &bull;{' '}
                    {app.annualRate.toFixed(2)}% p.a. &bull; {app.tenureMonths} months
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => handleDisburse(app)}
                >
                  Disburse Funds
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Filter Bar + Table */}
      <Card className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border-default space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin pb-0.5">
            {STATUS_TABS.map((tab) => {
              const isActive = statusFilter === tab.id;
              const count =
                tab.id === 'ALL'
                  ? loans.length
                  : loans.filter((l) => l.status === tab.id).length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                    isActive
                      ? 'bg-navy-900 text-white'
                      : 'bg-surface-subtle text-ink-secondary hover:bg-navy-50 hover:text-navy-900'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'px-1.5 rounded-full text-[11px] tabular-nums',
                      isActive ? 'bg-white/20 text-white' : 'bg-white text-ink-muted'
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                iconLeft={Search}
                placeholder="Search by loan number, borrower name, or product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-56">
              <Select
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Loan Products' },
                  ...LOAN_PRODUCTS.map((p) => ({ value: p.code, label: p.name })),
                ]}
                aria-label="Filter by product"
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          rowKey="loanNo"
          emptyTitle="No loan accounts match your filters"
          emptyDescription="Try clearing the search query or selecting another status tab."
        />
      </Card>

      {/* Amortization Schedule Modal */}
      {scheduleLoan && (
        <Modal
          open={Boolean(scheduleLoan)}
          onClose={() => setScheduleLoanNo(null)}
          title={`Amortization Schedule — ${scheduleLoan.loanNo}`}
          subtitle={`${scheduleLoan.customerName} • ${scheduleLoan.productName} (${scheduleLoan.annualRate.toFixed(2)}% ${scheduleLoan.interestMethod === 'FLAT_RATE' ? 'Flat' : 'Reducing'})`}
          size="xl"
          footer={
            <>
              <Button variant="outline" onClick={() => setScheduleLoanNo(null)}>
                Close
              </Button>
              {scheduleLoan.status !== 'CLOSED' && (
                <Button
                  variant="primary"
                  iconLeft={Banknote}
                  onClick={() => {
                    const ln = scheduleLoan.loanNo;
                    setScheduleLoanNo(null);
                    navigate(`/repayments?loan=${ln}`);
                  }}
                >
                  Record Payment
                </Button>
              )}
            </>
          }
        >
          <div className="space-y-4">
            {/* Summary Strip + Exact Reconciliation Check */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-surface-subtle border border-border-default">
                <div className="text-[11px] uppercase font-semibold text-ink-muted">Principal</div>
                <div className="text-sm font-bold tabular-nums text-ink-primary mt-0.5">
                  {formatCurrency(scheduleLoan.principal, preferences.currency)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface-subtle border border-border-default">
                <div className="text-[11px] uppercase font-semibold text-ink-muted">Monthly EMI</div>
                <div className="text-sm font-bold tabular-nums text-navy-900 mt-0.5">
                  {formatCurrency(scheduleLoan.emiAmount, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface-subtle border border-border-default">
                <div className="text-[11px] uppercase font-semibold text-ink-muted">Outstanding</div>
                <div className="text-sm font-bold tabular-nums text-ink-primary mt-0.5">
                  {formatCurrency(scheduleLoan.totalOutstanding, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div
                className={cn(
                  'p-3 rounded-lg border',
                  isReconciled
                    ? 'bg-status-success-bg border-emerald-200'
                    : 'bg-status-danger-bg border-red-200'
                )}
              >
                <div className="text-[11px] uppercase font-semibold text-ink-muted">
                  Principal Check
                </div>
                <div className="text-xs font-bold text-status-success mt-1 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isReconciled ? 'Exact Reconciliation' : 'Check Variance'}
                </div>
              </div>
            </div>

            <Card className="overflow-hidden">
              <CardHeader
                title={`Installments (${scheduleLoan.paidCount}/${scheduleLoan.tenureMonths} paid)`}
                subtitle={`Sum of principal due: ${formatCurrency(principalSum, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              />
              <DataTable
                columns={scheduleColumns}
                data={scheduleLoan.schedules}
                rowKey="installmentNo"
              />
            </Card>
          </div>
        </Modal>
      )}
    </div>
  );
}
