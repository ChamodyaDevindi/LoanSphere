import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Banknote,
  CheckCircle2,
  KeyRound,
  Layers,
  Plus,
  Printer,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useLoans } from '../loans/LoansContext';
import { useAuth } from '../../app/AuthProvider';
import { PAYMENT_METHODS } from '../../mocks/servicingData';
import { previewWaterfallAllocation } from '../../lib/loanMath';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/data-display/StatCard';
import { DataTable } from '../../components/data-display/DataTable';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatNumber,
} from '../../lib/formatters';
import { cn } from '../../lib/utils';

const STATUS_TABS = [
  { id: 'ALL', label: 'All Ledger Entries' },
  { id: 'POSTED', label: 'Posted' },
  { id: 'REVERSED', label: 'Reversed' },
  { id: 'REVERSAL', label: 'Reversal Entries' },
];

function makeIdempotencyKey() {
  return `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function RepaymentsPage() {
  const [searchParams] = useSearchParams();
  const { loans, repayments, postRepayment, reverseRepayment } = useLoans();
  const { user, preferences } = useAuth();

  const openLoans = useMemo(() => loans.filter((l) => l.status !== 'CLOSED'), [loans]);
  const queryLoan = searchParams.get('loan');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');

  // Record Payment Modal
  const [payOpen, setPayOpen] = useState(Boolean(queryLoan));
  const [selectedLoanNo, setSelectedLoanNo] = useState(queryLoan || openLoans[0]?.loanNo || '');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [referenceNo, setReferenceNo] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);
  const [remarks, setRemarks] = useState('');
  const [payError, setPayError] = useState('');

  // Receipt Modal
  const [activeReceipt, setActiveReceipt] = useState(null);

  // Reversal Modal
  const [reversalTarget, setReversalTarget] = useState(null);
  const [reversalReason, setReversalReason] = useState('');
  const [reversalError, setReversalError] = useState('');

  const selectedLoan = useMemo(
    () => openLoans.find((l) => l.loanNo === selectedLoanNo) ?? openLoans[0] ?? null,
    [openLoans, selectedLoanNo]
  );

  useEffect(() => {
    if (queryLoan && openLoans.some((l) => l.loanNo === queryLoan)) {
      setSelectedLoanNo(queryLoan);
      setPayOpen(true);
    }
  }, [queryLoan, openLoans]);

  useEffect(() => {
    if (selectedLoan && !amount) {
      setAmount(String(Math.round(selectedLoan.emiAmount)));
    }
  }, [selectedLoan, amount]);

  const waterfallPreview = useMemo(() => {
    if (!selectedLoan) return null;
    return previewWaterfallAllocation({
      amount: Number(amount) || 0,
      schedules: selectedLoan.schedules,
    });
  }, [selectedLoan, amount]);

  const metrics = useMemo(() => {
    const posted = repayments.filter((r) => r.status === 'POSTED');
    const netCollected = repayments
      .filter((r) => r.status === 'POSTED' || r.status === 'REVERSAL')
      .reduce((s, r) => s + r.amount, 0);
    const interestAndFees = posted.reduce(
      (s, r) => s + r.allocatedInterest + r.allocatedPenalty,
      0
    );
    const reversedCount = repayments.filter((r) => r.status === 'REVERSED').length;
    return {
      netCollected,
      postedCount: posted.length,
      reversedCount,
      interestAndFees,
    };
  }, [repayments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return repayments.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (methodFilter !== 'ALL' && r.paymentMethod !== methodFilter) return false;
      if (!q) return true;
      return (
        r.receiptNo.toLowerCase().includes(q) ||
        r.loanNo.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.referenceNo.toLowerCase().includes(q)
      );
    });
  }, [repayments, statusFilter, methodFilter, search]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const openPaymentModal = () => {
    const target = selectedLoan ?? openLoans[0];
    if (target) {
      setSelectedLoanNo(target.loanNo);
      setAmount(String(Math.round(target.emiAmount)));
    }
    setIdempotencyKey(makeIdempotencyKey());
    setReferenceNo('');
    setRemarks('');
    setPayError('');
    setPayOpen(true);
  };

  const handlePostPayment = (event) => {
    event.preventDefault();
    setPayError('');
    if (!selectedLoan) {
      setPayError('Select an active loan account.');
      return;
    }

    try {
      const receipt = postRepayment({
        loanNo: selectedLoan.loanNo,
        amount: Number(amount),
        paymentMethod,
        referenceNo,
        idempotencyKey,
        paymentDate,
        remarks,
        recordedBy: user,
      });
      setPayOpen(false);
      setActiveReceipt(receipt);
      setIdempotencyKey(makeIdempotencyKey());
      showToast(
        `Posted ${receipt.receiptNo} (${formatCurrency(receipt.amount, preferences.currency)}) using waterfall allocation.`
      );
    } catch (err) {
      setPayError(err.message);
    }
  };

  const handleConfirmReversal = (event) => {
    event.preventDefault();
    if (!reversalTarget) return;
    setReversalError('');
    try {
      const entry = reverseRepayment(reversalTarget.receiptNo, {
        reason: reversalReason,
        reversedBy: user,
      });
      setReversalTarget(null);
      setReversalReason('');
      showToast(
        `Created compensating reversal ${entry.receiptNo} for ${reversalTarget.receiptNo}.`
      );
    } catch (err) {
      setReversalError(err.message);
    }
  };

  const isReversalSameMaker =
    reversalTarget &&
    reversalTarget.recordedBy.email.toLowerCase() === user.email.toLowerCase();

  const columns = [
    {
      key: 'receiptNo',
      label: 'Receipt / Entry',
      render: (row) => (
        <div>
          <div className="font-semibold tabular-nums text-navy-900">{row.receiptNo}</div>
          <div className="text-[11px] font-mono text-ink-muted truncate max-w-[140px]">
            {row.reversalOf ? `Reversal of ${row.reversalOf}` : row.referenceNo}
          </div>
        </div>
      ),
    },
    {
      key: 'loanNo',
      label: 'Loan & Borrower',
      render: (row) => (
        <div>
          <Link
            to={`/customers/${row.customerId}`}
            className="font-medium text-ink-primary hover:text-navy-700 hover:underline whitespace-nowrap"
          >
            {row.customerName}
          </Link>
          <div className="text-xs text-ink-muted tabular-nums">{row.loanNo}</div>
        </div>
      ),
    },
    {
      key: 'paymentDate',
      label: 'Date & Method',
      render: (row) => (
        <div>
          <div className="text-sm text-ink-primary whitespace-nowrap">{formatDate(row.paymentDate)}</div>
          <div className="text-xs text-ink-muted">{row.paymentMethod}</div>
        </div>
      ),
    },
    {
      key: 'allocation',
      label: 'Waterfall Split (Fee / Int / Prin)',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1 text-[11px] tabular-nums whitespace-nowrap">
          <span className="px-1.5 py-0.5 rounded bg-status-danger-bg text-status-danger font-medium">
            F: {formatNumber(Math.round(Math.abs(row.allocatedPenalty)))}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-status-info-bg text-status-info font-medium">
            I: {formatNumber(Math.round(Math.abs(row.allocatedInterest)))}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-navy-100 text-navy-900 font-medium">
            P: {formatNumber(Math.round(Math.abs(row.allocatedPrincipal)))}
          </span>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      align: 'right',
      render: (row) => (
        <span
          className={cn(
            'font-semibold tabular-nums whitespace-nowrap',
            row.status === 'REVERSAL'
              ? 'text-status-danger'
              : row.status === 'REVERSED'
                ? 'text-ink-muted line-through'
                : 'text-status-success'
          )}
        >
          {row.amount >= 0 ? '+' : ''}
          {formatCurrency(row.amount, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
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
            iconLeft={ReceiptText}
            onClick={() => setActiveReceipt(row)}
          >
            Receipt
          </Button>
          {row.status === 'POSTED' && (
            <Button
              size="sm"
              variant="ghost"
              iconLeft={RotateCcw}
              className="text-status-danger hover:bg-status-danger-bg hover:text-status-danger"
              onClick={() => {
                setReversalTarget(row);
                setReversalReason('');
                setReversalError('');
              }}
            >
              Reverse
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Lending', to: '/loans' }, { label: 'Repayments' }]}
        title="Repayment Management"
        subtitle="Append-only collections ledger with idempotent posting, waterfall allocation, and audited reversals."
        actions={
          <Button variant="primary" iconLeft={Plus} onClick={openPaymentModal}>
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

      {/* KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Collected (Net)"
          value={formatCompactCurrency(metrics.netCollected, preferences.currency)}
          icon={Banknote}
          iconTone="success"
          caption="Posted minus reversals"
        />
        <StatCard
          label="Posted Receipts"
          value={formatNumber(metrics.postedCount)}
          icon={ReceiptText}
          iconTone="navy"
          caption="Verified ledger entries"
        />
        <StatCard
          label="Interest & Penalties"
          value={formatCompactCurrency(metrics.interestAndFees, preferences.currency)}
          icon={TrendingUp}
          iconTone="info"
          caption="Waterfall yield captured"
        />
        <StatCard
          label="Reversed Receipts"
          value={formatNumber(metrics.reversedCount)}
          icon={RotateCcw}
          iconTone={metrics.reversedCount > 0 ? 'danger' : 'navy'}
          caption="Retained via audit entries"
        />
      </section>

      {/* Filter Bar + Ledger Table */}
      <Card className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border-default space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin pb-0.5">
            {STATUS_TABS.map((tab) => {
              const isActive = statusFilter === tab.id;
              const count =
                tab.id === 'ALL'
                  ? repayments.length
                  : repayments.filter((r) => r.status === tab.id).length;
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
                placeholder="Search by receipt no, loan no, borrower, or bank reference..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-52">
              <Select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Payment Methods' },
                  ...PAYMENT_METHODS.map((m) => ({ value: m, label: m })),
                ]}
                aria-label="Filter by payment method"
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          rowKey="receiptNo"
          emptyTitle="No ledger entries found"
          emptyDescription="Adjust filters or record a new loan repayment."
        />
      </Card>

      {/* Record Repayment Modal with Live Waterfall Allocation Preview */}
      <Modal
        open={payOpen}
        onClose={() => {
          setPayOpen(false);
          setPayError('');
        }}
        title="Record Loan Repayment"
        subtitle="Funds automatically allocate via banking waterfall: Penalty → Interest → Principal."
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setPayOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="record-payment-form"
              iconLeft={CheckCircle2}
            >
              Post Payment
            </Button>
          </>
        }
      >
        <form id="record-payment-form" onSubmit={handlePostPayment} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            {payError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg bg-status-danger-bg border border-red-200 text-xs font-medium text-status-danger"
              >
                {payError}
              </div>
            )}

            <Select
              label="Loan Account *"
              value={selectedLoanNo}
              onChange={(e) => {
                const nextNo = e.target.value;
                setSelectedLoanNo(nextNo);
                const ln = openLoans.find((l) => l.loanNo === nextNo);
                if (ln) setAmount(String(Math.round(ln.emiAmount)));
              }}
              options={openLoans.map((l) => ({
                value: l.loanNo,
                label: `${l.loanNo} — ${l.customerName} (Bal: ${formatCompactCurrency(l.totalOutstanding, preferences.currency)})`,
              }))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={`Payment Amount (${preferences.currency}) *`}
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
              <Input
                label="Payment Date *"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Payment Method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
              />
              <Input
                label="Bank / Slip Reference"
                placeholder="e.g., SLIPS-905102"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
              />
            </div>

            <Input
              label="Idempotency Key (Prevents Double-Posting)"
              iconLeft={KeyRound}
              value={idempotencyKey}
              onChange={(e) => setIdempotencyKey(e.target.value)}
              hint="Re-submitting an existing key is safely rejected."
              required
            />

            <div className="space-y-1.5">
              <label htmlFor="payment-remarks" className="block text-xs font-medium text-ink-secondary">
                Cashier Remarks
              </label>
              <textarea
                id="payment-remarks"
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Optional note for receipt & audit log..."
                className="w-full p-3 text-sm bg-white border border-border-default rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700"
              />
            </div>
          </div>

          {/* Live Waterfall Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-xl bg-navy-950 text-white p-5 space-y-4 h-full">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Layers className="w-4 h-4 text-navy-300" />
                <span>Live Waterfall Allocation Preview</span>
              </div>

              {waterfallPreview && (
                <>
                  <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                    <div className="p-2.5 rounded-lg bg-white/10">
                      <div className="text-slate-400">1. Penalty</div>
                      <div className="font-bold text-red-300 mt-0.5">
                        {formatCurrency(waterfallPreview.totalPenalty, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white/10">
                      <div className="text-slate-400">2. Interest</div>
                      <div className="font-bold text-sky-300 mt-0.5">
                        {formatCurrency(waterfallPreview.totalInterest, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white/10">
                      <div className="text-slate-400">3. Principal</div>
                      <div className="font-bold text-emerald-300 mt-0.5">
                        {formatCurrency(waterfallPreview.totalPrincipal, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-white/10 pt-3">
                    <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
                      Installments Affected ({waterfallPreview.allocations.length})
                    </div>
                    {waterfallPreview.allocations.length === 0 ? (
                      <p className="text-xs text-slate-400">Enter an amount to preview allocation.</p>
                    ) : (
                      <ul className="space-y-2 max-h-52 overflow-y-auto scrollbar-thin pr-1">
                        {waterfallPreview.allocations.map((alloc) => (
                          <li
                            key={alloc.installmentNo}
                            className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold">
                                Installment #{alloc.installmentNo} &bull; {formatDate(alloc.dueDate)}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/15">
                                {alloc.resultingStatus}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-slate-300 tabular-nums">
                              <span>Fee: {formatNumber(alloc.allocatedPenalty)}</span>
                              <span>Int: {formatNumber(alloc.allocatedInterest)}</span>
                              <span>Prin: {formatNumber(alloc.allocatedPrincipal)}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {waterfallPreview.unappliedSurplus > 0 && (
                    <div className="p-2.5 rounded-lg bg-amber-500/20 border border-amber-400/30 text-xs text-amber-200 tabular-nums">
                      Excess above total payoff:{' '}
                      <strong>
                        {formatCurrency(waterfallPreview.unappliedSurplus, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </strong>{' '}
                      (not applied).
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* Printable Receipt Modal */}
      {activeReceipt && (
        <Modal
          open={Boolean(activeReceipt)}
          onClose={() => setActiveReceipt(null)}
          title={`Payment Advice — ${activeReceipt.receiptNo}`}
          subtitle="Immutable ledger receipt record"
          size="md"
          footer={
            <>
              <Button variant="outline" onClick={() => setActiveReceipt(null)}>
                Close
              </Button>
              <Button variant="primary" iconLeft={Printer} onClick={() => window.print()}>
                Print Receipt
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-border-default">
              <div>
                <div className="text-lg font-bold text-navy-900">LoanSphere Banking</div>
                <div className="text-xs text-ink-muted">Official Loan Repayment Receipt</div>
              </div>
              <StatusBadge status={activeReceipt.status} showDot />
            </div>

            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
              <div>
                <span className="text-ink-muted">Receipt No</span>
                <div className="font-semibold tabular-nums text-ink-primary mt-0.5">
                  {activeReceipt.receiptNo}
                </div>
              </div>
              <div>
                <span className="text-ink-muted">Loan Account</span>
                <div className="font-semibold tabular-nums text-ink-primary mt-0.5">
                  {activeReceipt.loanNo}
                </div>
              </div>
              <div>
                <span className="text-ink-muted">Borrower</span>
                <div className="font-semibold text-ink-primary mt-0.5">
                  {activeReceipt.customerName}
                </div>
              </div>
              <div>
                <span className="text-ink-muted">Payment Date</span>
                <div className="font-semibold text-ink-primary mt-0.5">
                  {formatDate(activeReceipt.paymentDate)}
                </div>
              </div>
              <div>
                <span className="text-ink-muted">Method / Reference</span>
                <div className="font-medium text-ink-primary mt-0.5">
                  {activeReceipt.paymentMethod} ({activeReceipt.referenceNo})
                </div>
              </div>
              <div>
                <span className="text-ink-muted">Recorded By</span>
                <div className="font-medium text-ink-primary mt-0.5">
                  {activeReceipt.recordedBy.name}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-surface-subtle border border-border-default space-y-2 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-ink-secondary">Allocated Penalty / Fees</span>
                <span className="font-medium">
                  {formatCurrency(activeReceipt.allocatedPenalty, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Allocated Interest</span>
                <span className="font-medium">
                  {formatCurrency(activeReceipt.allocatedInterest, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Allocated Principal</span>
                <span className="font-medium">
                  {formatCurrency(activeReceipt.allocatedPrincipal, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="pt-2 border-t border-border-strong flex justify-between text-sm font-bold text-navy-900">
                <span>Total Amount</span>
                <span>
                  {formatCurrency(activeReceipt.amount, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-ink-muted">
              <div>Idempotency Key: <span className="font-mono">{activeReceipt.idempotencyKey}</span></div>
              <div className="mt-0.5">Remarks: {activeReceipt.remarks}</div>
            </div>
          </div>
        </Modal>
      )}

      {/* Reversal Modal (Maker-Checker Protected) */}
      {reversalTarget && (
        <Modal
          open={Boolean(reversalTarget)}
          onClose={() => setReversalTarget(null)}
          title={`Reverse Receipt ${reversalTarget.receiptNo}`}
          subtitle="Creates an append-only compensating entry and restores installment balances."
          size="sm"
          footer={
            <>
              <Button variant="outline" onClick={() => setReversalTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                type="submit"
                form="reversal-form"
                disabled={isReversalSameMaker}
              >
                Confirm Reversal
              </Button>
            </>
          }
        >
          <form id="reversal-form" onSubmit={handleConfirmReversal} className="space-y-4">
            {isReversalSameMaker && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-status-warning-bg border border-amber-200 text-xs text-status-warning"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Segregation of Duties:</strong> You posted this receipt. Switch to a
                  different reviewer on <Link to="/login" className="underline font-semibold">/login</Link> to authorize the reversal.
                </span>
              </div>
            )}

            {reversalError && (
              <div
                role="alert"
                className="px-3 py-2 rounded-lg bg-status-danger-bg border border-red-200 text-xs font-medium text-status-danger"
              >
                {reversalError}
              </div>
            )}

            <div className="p-3 rounded-lg bg-surface-subtle border border-border-default text-xs space-y-1 tabular-nums">
              <div className="flex justify-between">
                <span className="text-ink-muted">Loan Account</span>
                <span className="font-semibold text-ink-primary">{reversalTarget.loanNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Amount to Reverse</span>
                <span className="font-semibold text-status-danger">
                  -{formatCurrency(reversalTarget.amount, preferences.currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Posted By</span>
                <span className="font-medium text-ink-primary">{reversalTarget.recordedBy.name}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reversal-reason" className="block text-xs font-medium text-ink-secondary">
                Mandatory Reversal Reason *
              </label>
              <textarea
                id="reversal-reason"
                rows={3}
                disabled={isReversalSameMaker}
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                placeholder="e.g., Dishonored cheque, duplicate bank slip, wrong account..."
                className="w-full p-3 text-sm bg-white border border-border-default rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700 disabled:bg-surface-subtle"
              />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
