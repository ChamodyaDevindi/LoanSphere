import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Clock3,
  FileText,
  Gauge,
  Plus,
  Search,
  Send,
  Wallet,
} from 'lucide-react';
import { useApplications } from './ApplicationsContext';
import { useCustomers } from '../customers/CustomersContext';
import { useAuth } from '../../app/AuthProvider';
import { LOAN_PRODUCTS } from '../../mocks/loansData';
import {
  calculateDti,
  calculateEmi,
  calculateProcessingFee,
  classifyRiskBand,
} from '../../lib/loanMath';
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
  formatPercent,
} from '../../lib/formatters';
import { cn } from '../../lib/utils';

const STATUS_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'DRAFT', label: 'Draft' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'UNDER_REVIEW', label: 'Under Review' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
];

export function LoanApplicationsPage() {
  const navigate = useNavigate();
  const { applications, createApplication, submitDraft } = useApplications();
  const { customers } = useCustomers();
  const { user, preferences } = useAuth();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [productFilter, setProductFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');

  // New Application Wizard Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id ?? '');
  const [selectedProductCode, setSelectedProductCode] = useState(LOAN_PRODUCTS[0].code);
  const [requestedAmount, setRequestedAmount] = useState(1500000);
  const [tenureMonths, setTenureMonths] = useState(36);
  const [purpose, setPurpose] = useState('');
  const [formError, setFormError] = useState('');

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) ?? customers[0];
  const selectedProduct =
    LOAN_PRODUCTS.find((p) => p.code === selectedProductCode) ?? LOAN_PRODUCTS[0];

  const preview = useMemo(() => {
    const { emi, totalInterest, totalPayable } = calculateEmi({
      principal: requestedAmount,
      annualRatePercent: selectedProduct.annualRate,
      tenureMonths,
      interestMethod: selectedProduct.interestMethod,
    });
    const fee = calculateProcessingFee({
      principal: requestedAmount,
      feePercent: selectedProduct.processingFeePct,
    });
    const dtiRatio = calculateDti({
      existingMonthlyDebt: selectedCustomer?.existingMonthlyDebt ?? 0,
      proposedEmi: emi,
      monthlyIncome: selectedCustomer?.monthlyIncome ?? 0,
    });
    const riskBand = classifyRiskBand({
      dtiRatio,
      creditScore: selectedCustomer?.creditScore ?? 680,
    });
    return { emi, totalInterest, totalPayable, fee, dtiRatio, riskBand };
  }, [requestedAmount, tenureMonths, selectedProduct, selectedCustomer]);

  const metrics = useMemo(() => {
    const total = applications.length;
    const pending = applications.filter(
      (a) => a.status === 'PENDING' || a.status === 'UNDER_REVIEW'
    ).length;
    const volume = applications.reduce((sum, a) => sum + a.requestedAmount, 0);
    const avgDti =
      total > 0 ? applications.reduce((sum, a) => sum + a.dtiRatio, 0) / total : 0;
    return { total, pending, volume, avgDti };
  }, [applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (productFilter !== 'ALL' && a.productCode !== productFilter) return false;
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.customerName.toLowerCase().includes(q) ||
        a.customerNo.toLowerCase().includes(q) ||
        a.productName.toLowerCase().includes(q)
      );
    });
  }, [applications, statusFilter, productFilter, search]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3600);
  };

  const handleProductChange = (code) => {
    setSelectedProductCode(code);
    const product = LOAN_PRODUCTS.find((p) => p.code === code);
    if (product) {
      setRequestedAmount((prev) =>
        Math.min(product.maxAmount, Math.max(product.minAmount, Number(prev) || product.minAmount))
      );
      setTenureMonths((prev) =>
        Math.min(product.maxTenure, Math.max(product.minTenure, Number(prev) || product.minTenure))
      );
    }
  };

  const handleCreate = (saveAsDraft) => {
    setFormError('');
    const amt = Number(requestedAmount);
    const tenure = Number(tenureMonths);

    if (!selectedCustomer) {
      setFormError('Please select a borrower.');
      return;
    }
    if (amt < selectedProduct.minAmount || amt > selectedProduct.maxAmount) {
      setFormError(
        `Amount must be between ${formatCurrency(selectedProduct.minAmount, preferences.currency)} and ${formatCurrency(selectedProduct.maxAmount, preferences.currency)} for ${selectedProduct.name}.`
      );
      return;
    }
    if (tenure < selectedProduct.minTenure || tenure > selectedProduct.maxTenure) {
      setFormError(
        `Tenure must be between ${selectedProduct.minTenure} and ${selectedProduct.maxTenure} months.`
      );
      return;
    }
    if (!purpose.trim()) {
      setFormError('Please enter the loan purpose.');
      return;
    }

    const created = createApplication(
      {
        customerId: selectedCustomer.id,
        customerName: selectedCustomer.fullName,
        customerNo: selectedCustomer.customerNo,
        productCode: selectedProduct.code,
        productName: selectedProduct.name,
        interestMethod: selectedProduct.interestMethod,
        annualRate: selectedProduct.annualRate,
        requestedAmount: amt,
        tenureMonths: tenure,
        calculatedEmi: preview.emi,
        dtiRatio: preview.dtiRatio,
        monthlyIncome: selectedCustomer.monthlyIncome,
        existingMonthlyDebt: selectedCustomer.existingMonthlyDebt,
        creditScore: selectedCustomer.creditScore,
        riskBand: preview.riskBand,
        purpose,
        branch: selectedCustomer.branch,
        saveAsDraft,
      },
      user
    );

    setModalOpen(false);
    setPurpose('');
    showToast(
      saveAsDraft
        ? `Draft ${created.id} saved.`
        : `Application ${created.id} submitted to the Approval Queue.`
    );
  };

  const columns = [
    {
      key: 'id',
      label: 'Application',
      render: (row) => (
        <div>
          <div className="font-semibold tabular-nums text-navy-900">{row.id}</div>
          <div className="text-xs text-ink-muted">{formatDate(row.submittedDate)}</div>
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
      label: 'Product & Terms',
      render: (row) => (
        <div>
          <div className="text-sm text-ink-primary whitespace-nowrap">{row.productName}</div>
          <div className="text-xs text-ink-muted tabular-nums">
            {row.annualRate.toFixed(2)}% &bull; {row.tenureMonths} mo
          </div>
        </div>
      ),
    },
    {
      key: 'requestedAmount',
      label: 'Requested Amount',
      align: 'right',
      render: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-semibold tabular-nums text-ink-primary">
            {formatCurrency(row.requestedAmount, preferences.currency)}
          </div>
          <div className="text-xs text-ink-muted tabular-nums">
            EMI: {formatCurrency(row.calculatedEmi, preferences.currency)}
          </div>
        </div>
      ),
    },
    {
      key: 'dtiRatio',
      label: 'DTI %',
      align: 'right',
      render: (row) => (
        <span
          className={cn(
            'font-semibold tabular-nums text-sm',
            row.dtiRatio >= 45
              ? 'text-status-danger'
              : row.dtiRatio >= 35
                ? 'text-status-warning'
                : 'text-status-success'
          )}
        >
          {formatPercent(row.dtiRatio)}
        </span>
      ),
    },
    {
      key: 'riskBand',
      label: 'Risk',
      render: (row) => <StatusBadge status={row.riskBand} />,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} showDot />,
    },
    {
      key: 'action',
      label: 'Action',
      align: 'right',
      render: (row) => {
        if (row.status === 'DRAFT') {
          return (
            <Button
              size="sm"
              variant="secondary"
              iconLeft={Send}
              onClick={() => {
                submitDraft(row.id, user);
                showToast(`${row.id} submitted to Approval Queue.`);
              }}
            >
              Submit
            </Button>
          );
        }
        if (row.status === 'PENDING' || row.status === 'UNDER_REVIEW') {
          return (
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/approvals?id=${row.id}`)}
            >
              Review
            </Button>
          );
        }
        return (
          <span className="text-xs text-ink-muted whitespace-nowrap">
            {row.createdBy?.name?.split(' ')[0]}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Lending', to: '/applications' }, { label: 'Loan Applications' }]}
        title="Loan Applications"
        subtitle="Originate new loan requests with live EMI, DTI affordability, and risk band scoring."
        actions={
          <Button variant="primary" iconLeft={Plus} onClick={() => setModalOpen(true)}>
            New Loan Application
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

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Applications"
          value={formatNumber(metrics.total)}
          icon={FileText}
          iconTone="navy"
          caption="All pipeline stages"
        />
        <StatCard
          label="Pending Review"
          value={formatNumber(metrics.pending)}
          icon={Clock3}
          iconTone="warning"
          actionLabel="Open Queue"
          actionTo="/approvals"
        />
        <StatCard
          label="Requested Volume"
          value={formatCompactCurrency(metrics.volume, preferences.currency)}
          icon={Wallet}
          iconTone="navy"
          caption="Total pipeline amount"
        />
        <StatCard
          label="Average DTI Ratio"
          value={formatPercent(metrics.avgDti)}
          icon={Gauge}
          iconTone={metrics.avgDti >= 45 ? 'danger' : 'info'}
          caption="Policy threshold: 45%"
        />
      </section>

      {/* Filters & Table */}
      <Card className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border-default space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin pb-0.5">
            {STATUS_TABS.map((tab) => {
              const isActive = statusFilter === tab.id;
              const count =
                tab.id === 'ALL'
                  ? applications.length
                  : applications.filter((a) => a.status === tab.id).length;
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
                placeholder="Search by application no, borrower name, or product..."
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
          rowKey="id"
          emptyTitle="No matching applications"
          emptyDescription="Adjust your filters or originate a new loan application."
        />
      </Card>

      {/* New Application Modal with Live EMI & DTI Calculator */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setFormError('');
        }}
        title="New Loan Application"
        subtitle="Originated applications enter the Maker-Checker Approval Queue."
        size="xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="outline" onClick={() => handleCreate(true)}>
              Save as Draft
            </Button>
            <Button variant="primary" iconLeft={Send} onClick={() => handleCreate(false)}>
              Submit for Approval
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-4">
            {formError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg bg-status-danger-bg border border-red-200 text-xs font-medium text-status-danger"
              >
                {formError}
              </div>
            )}

            <Select
              label="Select Borrower *"
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              options={customers.map((c) => ({
                value: c.id,
                label: `${c.fullName} (${c.customerNo}) • KYC: ${c.kycStatus}`,
              }))}
            />

            {selectedCustomer?.kycStatus !== 'VERIFIED' && (
              <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-status-warning-bg border border-amber-200 text-xs text-status-warning">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Borrower KYC is currently <strong>{selectedCustomer?.kycStatus}</strong>.
                  Disbursement requires Verified KYC.
                </span>
              </div>
            )}

            <Select
              label="Loan Product *"
              value={selectedProductCode}
              onChange={(e) => handleProductChange(e.target.value)}
              options={LOAN_PRODUCTS.map((p) => ({
                value: p.code,
                label: `${p.name} — ${p.annualRate}% (${p.interestMethod === 'FLAT_RATE' ? 'Flat' : 'Reducing'})`,
              }))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={`Requested Amount (${preferences.currency}) *`}
                type="number"
                min={selectedProduct.minAmount}
                max={selectedProduct.maxAmount}
                step="50000"
                value={requestedAmount}
                onChange={(e) => setRequestedAmount(e.target.value)}
                hint={`Bounds: ${formatCompactCurrency(selectedProduct.minAmount, preferences.currency)} – ${formatCompactCurrency(selectedProduct.maxAmount, preferences.currency)}`}
              />
              <Input
                label="Tenure (Months) *"
                type="number"
                min={selectedProduct.minTenure}
                max={selectedProduct.maxTenure}
                value={tenureMonths}
                onChange={(e) => setTenureMonths(e.target.value)}
                hint={`Bounds: ${selectedProduct.minTenure} – ${selectedProduct.maxTenure} months`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="loan-purpose" className="block text-xs font-medium text-ink-secondary">
                Loan Purpose *
              </label>
              <textarea
                id="loan-purpose"
                rows={3}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Describe how funds will be utilized..."
                className="w-full p-3 text-sm bg-white border border-border-default rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700"
              />
            </div>
          </div>

          {/* Right Live Calculator Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl bg-navy-950 text-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Calculator className="w-4 h-4 text-navy-300" />
                  <span>Live EMI &amp; Risk Preview</span>
                </div>
                <StatusBadge status={preview.riskBand} />
              </div>

              <div>
                <div className="text-xs text-slate-400">Estimated Monthly Installment (EMI)</div>
                <div className="text-3xl font-bold tabular-nums tracking-tight mt-0.5">
                  {formatCurrency(Math.round(preview.emi), preferences.currency)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {selectedProduct.annualRate.toFixed(2)}% p.a. &bull;{' '}
                  {selectedProduct.interestMethod === 'FLAT_RATE' ? 'Flat Rate' : 'Reducing Balance'}
                </div>
              </div>

              <div className="border-t border-white/10 pt-3.5 space-y-2 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Interest Payable</span>
                  <span className="font-semibold">
                    {formatCurrency(Math.round(preview.totalInterest), preferences.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Repayment Amount</span>
                  <span className="font-semibold">
                    {formatCurrency(Math.round(preview.totalPayable), preferences.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    Processing Fee ({selectedProduct.processingFeePct}%)
                  </span>
                  <span className="font-semibold">
                    {formatCurrency(Math.round(preview.fee), preferences.currency)}
                  </span>
                </div>
              </div>

              <div className="border-t border-white/10 pt-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">Projected DTI Ratio</span>
                  <span
                    className={cn(
                      'font-bold tabular-nums',
                      preview.dtiRatio >= 45
                        ? 'text-red-300'
                        : preview.dtiRatio >= 35
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                    )}
                  >
                    {formatPercent(preview.dtiRatio)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      preview.dtiRatio >= 45
                        ? 'bg-red-400'
                        : preview.dtiRatio >= 35
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    )}
                    style={{ width: `${Math.min(100, preview.dtiRatio)}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-400">
                  Income: {formatCurrency(selectedCustomer?.monthlyIncome ?? 0, preferences.currency)} &bull; Existing debt:{' '}
                  {formatCurrency(selectedCustomer?.existingMonthlyDebt ?? 0, preferences.currency)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

