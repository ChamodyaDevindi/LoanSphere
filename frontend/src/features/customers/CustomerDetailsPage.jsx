import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  Mail,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useCustomers } from './CustomersContext';
import { useAuth } from '../../app/AuthProvider';
import {
  BRANCH_OPTIONS,
  EMPLOYMENT_TYPES,
  getCreditBand,
  maskNationalId,
} from '../../mocks/customersData';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { DataTable } from '../../components/data-display/DataTable';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatCurrency, formatDate, formatPercent } from '../../lib/formatters';
import { cn } from '../../lib/utils';

const DETAIL_TABS = [
  { id: 'overview', label: 'Overview', icon: User },
  { id: 'applications', label: 'Loan Applications', icon: FileText },
  { id: 'loans', label: 'Active Loans', icon: CreditCard },
  { id: 'repayments', label: 'Repayments', icon: Banknote },
  { id: 'documents', label: 'Documents (KYC)', icon: FileCheck2 },
];

export function CustomerDetailsPage() {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const { getCustomerById, updateCustomer, updateKycStatus } = useCustomers();
  const { preferences } = useAuth();

  const customer = getCustomerById(customerId);
  const [activeTab, setActiveTab] = useState('overview');
  const [revealNic, setRevealNic] = useState(false);
  const [toast, setToast] = useState('');

  // KYC Modal
  const [kycModalOpen, setKycModalOpen] = useState(false);
  const [kycDecision, setKycDecision] = useState('VERIFIED');
  const [kycRemarks, setKycRemarks] = useState('');

  // Edit Profile Modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);

  if (!customer) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Customers', to: '/customers' }, { label: 'Not Found' }]}
          title="Customer Not Found"
        />
        <Card padding className="py-12">
          <EmptyState
            title="Borrower record not found"
            description="The customer ID in the URL does not exist in the directory."
            action={
              <Link to="/customers">
                <Button variant="primary" iconLeft={ArrowLeft}>
                  Back to Customers
                </Button>
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const creditBand = getCreditBand(customer.creditScore);
  const scorePercent = Math.min(100, Math.max(0, ((customer.creditScore - 300) / 550) * 100));
  const monthlySurplus = Math.max(0, customer.monthlyIncome - customer.existingMonthlyDebt);
  const dtiPercent =
    customer.monthlyIncome > 0
      ? (customer.existingMonthlyDebt / customer.monthlyIncome) * 100
      : 0;

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 3200);
  };

  const openKycModal = () => {
    setKycDecision(customer.kycStatus === 'VERIFIED' ? 'VERIFIED' : 'VERIFIED');
    setKycRemarks(customer.kycRemarks ?? '');
    setKycModalOpen(true);
  };

  const handleSaveKyc = (event) => {
    event.preventDefault();
    updateKycStatus(customer.id, kycDecision, kycRemarks);
    setKycModalOpen(false);
    notify(`KYC status updated to ${kycDecision}.`);
  };

  const openEditModal = () => {
    setEditForm({
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      branch: customer.branch,
      employmentType: customer.employmentType,
      employer: customer.employer,
      monthlyIncome: customer.monthlyIncome,
      existingMonthlyDebt: customer.existingMonthlyDebt,
    });
    setEditOpen(true);
  };

  const handleSaveEdit = (event) => {
    event.preventDefault();
    updateCustomer(customer.id, {
      ...editForm,
      monthlyIncome: Number(editForm.monthlyIncome) || 0,
      existingMonthlyDebt: Number(editForm.existingMonthlyDebt) || 0,
    });
    setEditOpen(false);
    notify('Customer profile updated.');
  };

  const applicationColumns = [
    {
      key: 'id',
      label: 'Application No',
      render: (row) => <span className="font-semibold tabular-nums text-navy-900">{row.id}</span>,
    },
    { key: 'product', label: 'Product' },
    {
      key: 'amount',
      label: 'Requested Amount',
      align: 'right',
      render: (row) => (
        <span className="font-semibold tabular-nums">
          {formatCurrency(row.amount, preferences.currency)}
        </span>
      ),
    },
    {
      key: 'tenureMonths',
      label: 'Tenure',
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.tenureMonths} mo</span>,
    },
    {
      key: 'submittedDate',
      label: 'Submitted',
      render: (row) => <span className="text-ink-secondary">{formatDate(row.submittedDate)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} showDot />,
    },
  ];

  const loanColumns = [
    {
      key: 'loanNo',
      label: 'Loan No',
      render: (row) => <span className="font-semibold tabular-nums text-navy-900">{row.loanNo}</span>,
    },
    { key: 'product', label: 'Product' },
    {
      key: 'principal',
      label: 'Principal',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums">{formatCurrency(row.principal, preferences.currency)}</span>
      ),
    },
    {
      key: 'outstanding',
      label: 'Outstanding',
      align: 'right',
      render: (row) => (
        <span className="font-semibold tabular-nums">
          {formatCurrency(row.outstanding, preferences.currency)}
        </span>
      ),
    },
    {
      key: 'rate',
      label: 'Rate',
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.rate.toFixed(2)}%</span>,
    },
    {
      key: 'dpd',
      label: 'DPD',
      align: 'center',
      render: (row) => (
        <span
          className={cn(
            'px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums',
            row.dpd > 0
              ? 'bg-status-danger-bg text-status-danger'
              : 'bg-status-success-bg text-status-success'
          )}
        >
          {row.dpd}d
        </span>
      ),
    },
    {
      key: 'nextDueDate',
      label: 'Next Due',
      render: (row) => <span className="text-ink-secondary">{formatDate(row.nextDueDate)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} showDot />,
    },
  ];

  const repaymentColumns = [
    {
      key: 'receiptNo',
      label: 'Receipt No',
      render: (row) => <span className="font-semibold tabular-nums text-navy-900">{row.receiptNo}</span>,
    },
    {
      key: 'loanNo',
      label: 'Loan No',
      render: (row) => <span className="tabular-nums text-ink-secondary">{row.loanNo}</span>,
    },
    {
      key: 'date',
      label: 'Payment Date',
      render: (row) => <span>{formatDate(row.date)}</span>,
    },
    { key: 'method', label: 'Method' },
    {
      key: 'amount',
      label: 'Amount',
      align: 'right',
      render: (row) => (
        <span
          className={cn(
            'font-semibold tabular-nums',
            row.status === 'REVERSED' ? 'text-status-danger line-through' : 'text-status-success'
          )}
        >
          {formatCurrency(row.amount, preferences.currency)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Customers', to: '/customers' },
          { label: customer.customerNo },
        ]}
        title={customer.fullName}
        subtitle={`Customer profile and full lending relationship • ${customer.branch}`}
        actions={
          <>
            <Link to="/customers">
              <Button variant="ghost" iconLeft={ArrowLeft}>
                Back
              </Button>
            </Link>
            <Button variant="outline" iconLeft={Edit3} onClick={openEditModal}>
              Edit Profile
            </Button>
            <Button variant="outline" iconLeft={ShieldCheck} onClick={openKycModal}>
              Review KYC
            </Button>
            <Button
              variant="primary"
              iconLeft={Plus}
              onClick={() => navigate('/applications')}
            >
              New Loan Application
            </Button>
          </>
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

      {/* Borrower Header & Credit Score Card */}
      <Card padding>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <Avatar name={customer.fullName} size="lg" className="w-16 h-16 text-lg bg-navy-900" />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-navy-50 text-navy-800">
                  {customer.customerNo}
                </span>
                <StatusBadge status={customer.kycStatus} showDot />
                <span className="text-xs text-ink-muted inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Joined {formatDate(customer.joinedDate)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-ink-muted" /> {customer.email}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-ink-muted" /> {customer.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-ink-muted" /> {customer.branch}
                </span>
              </div>

              <div className="text-xs text-ink-muted">
                KYC Remarks: <span className="text-ink-secondary">{customer.kycRemarks}</span>
              </div>
            </div>
          </div>

          {/* Credit Score Gauge */}
          <div className="w-full lg:w-64 shrink-0 p-4 rounded-xl bg-surface-subtle border border-border-default">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Credit Score
              </span>
              <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold', creditBand.className)}>
                {creditBand.label}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tabular-nums text-ink-primary">
                {customer.creditScore}
              </span>
              <span className="text-xs text-ink-muted">/ 850</span>
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-all', creditBand.bar)}
                style={{ width: `${scorePercent}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Financial Snapshot Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card padding>
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Monthly Income
          </div>
          <div className="mt-1.5 text-xl font-bold tabular-nums text-ink-primary">
            {formatCurrency(customer.monthlyIncome, preferences.currency)}
          </div>
          <div className="text-xs text-ink-muted mt-1">{customer.employmentType}</div>
        </Card>

        <Card padding>
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Existing Monthly Debt
          </div>
          <div className="mt-1.5 text-xl font-bold tabular-nums text-ink-primary">
            {formatCurrency(customer.existingMonthlyDebt, preferences.currency)}
          </div>
          <div className="text-xs text-ink-muted mt-1">Declared monthly obligations</div>
        </Card>

        <Card padding>
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Available Surplus
          </div>
          <div className="mt-1.5 text-xl font-bold tabular-nums text-status-success">
            {formatCurrency(monthlySurplus, preferences.currency)}
          </div>
          <div className="text-xs text-ink-muted mt-1">Net repayment capacity</div>
        </Card>

        <Card padding>
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Current DTI Ratio
          </div>
          <div
            className={cn(
              'mt-1.5 text-xl font-bold tabular-nums',
              dtiPercent >= 45
                ? 'text-status-danger'
                : dtiPercent >= 35
                  ? 'text-status-warning'
                  : 'text-status-success'
            )}
          >
            {formatPercent(dtiPercent)}
          </div>
          <div className="text-xs text-ink-muted mt-1">Bank threshold: 45.0% max</div>
        </Card>
      </section>

      {/* Tabs */}
      <div className="border-b border-border-default overflow-x-auto scrollbar-thin">
        <nav className="flex gap-1 min-w-max" aria-label="Customer sections">
          {DETAIL_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const count =
              tab.id === 'applications'
                ? customer.applications.length
                : tab.id === 'loans'
                  ? customer.loans.length
                  : tab.id === 'repayments'
                    ? customer.repayments.length
                    : tab.id === 'documents'
                      ? customer.documents.length
                      : null;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer',
                  isActive
                    ? 'border-navy-900 text-navy-900'
                    : 'border-transparent text-ink-muted hover:text-ink-primary hover:border-border-strong'
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {count !== null && (
                  <span
                    className={cn(
                      'px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums',
                      isActive ? 'bg-navy-100 text-navy-900' : 'bg-surface-subtle text-ink-muted'
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Panels */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader
              title="Identity & Contact Details"
              action={
                <button
                  type="button"
                  onClick={() => setRevealNic((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700 hover:underline cursor-pointer"
                >
                  {revealNic ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {revealNic ? 'Mask NIC' : 'Reveal NIC'}
                </button>
              }
            />
            <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div>
                <div className="text-xs text-ink-muted">NIC / BR Number</div>
                <div className="font-mono font-semibold text-ink-primary mt-0.5 tabular-nums">
                  {revealNic ? customer.nationalId : maskNationalId(customer.nationalId)}
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Date of Birth / Incorporation</div>
                <div className="font-medium text-ink-primary mt-0.5">
                  {formatDate(customer.dateOfBirth)}
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Email Address</div>
                <div className="font-medium text-ink-primary mt-0.5 break-all">{customer.email}</div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Phone Number</div>
                <div className="font-medium text-ink-primary mt-0.5 tabular-nums">{customer.phone}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-ink-muted">Address</div>
                <div className="font-medium text-ink-primary mt-0.5 inline-flex items-start gap-1.5">
                  <MapPin className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" />
                  <span>{customer.address}</span>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Employment & Banking Relationship" />
            <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div>
                <div className="text-xs text-ink-muted">Employment Type</div>
                <div className="font-medium text-ink-primary mt-0.5">{customer.employmentType}</div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Employer / Entity</div>
                <div className="font-medium text-ink-primary mt-0.5">{customer.employer}</div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Home Branch</div>
                <div className="font-medium text-ink-primary mt-0.5">{customer.branch}</div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">KYC Verification</div>
                <div className="mt-1">
                  <StatusBadge status={customer.kycStatus} showDot />
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-ink-muted">Verification Remarks</div>
                <div className="text-sm text-ink-secondary mt-0.5 leading-relaxed">
                  {customer.kycRemarks}
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {activeTab === 'applications' && (
        <Card className="overflow-hidden">
          <CardHeader title="Loan Applications" subtitle="Historical and in-progress applications" />
          <DataTable
            columns={applicationColumns}
            data={customer.applications}
            rowKey="id"
            emptyTitle="No loan applications yet"
            emptyDescription="Start a new application for this borrower from Loan Applications."
          />
        </Card>
      )}

      {activeTab === 'loans' && (
        <Card className="overflow-hidden">
          <CardHeader title="Active & Servicing Loans" subtitle="Balances, rates, and DPD status" />
          <DataTable
            columns={loanColumns}
            data={customer.loans}
            rowKey="loanNo"
            emptyTitle="No active loans"
            emptyDescription="This borrower does not currently hold any disbursed loan accounts."
          />
        </Card>
      )}

      {activeTab === 'repayments' && (
        <Card className="overflow-hidden">
          <CardHeader title="Repayment History" subtitle="Receipts and reversal ledger entries" />
          <DataTable
            columns={repaymentColumns}
            data={customer.repayments}
            rowKey="receiptNo"
            emptyTitle="No repayments recorded"
            emptyDescription="Posted payment receipts for this customer will appear here."
          />
        </Card>
      )}

      {activeTab === 'documents' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {customer.documents.map((doc) => (
            <Card key={doc.id} padding className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-navy-50 text-navy-700 flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink-primary truncate">{doc.name}</div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    {doc.type} &bull; Uploaded {formatDate(doc.uploadedAt)}
                  </div>
                </div>
              </div>
              <StatusBadge status={doc.status} />
            </Card>
          ))}
        </div>
      )}

      {/* KYC Review Modal */}
      <Modal
        open={kycModalOpen}
        onClose={() => setKycModalOpen(false)}
        title="Review KYC Verification"
        subtitle={`Update compliance status for ${customer.fullName} (${customer.customerNo})`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setKycModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="kyc-review-form">
              Save Decision
            </Button>
          </>
        }
      >
        <form id="kyc-review-form" onSubmit={handleSaveKyc} className="space-y-4">
          <Select
            label="KYC Decision"
            value={kycDecision}
            onChange={(e) => setKycDecision(e.target.value)}
            options={[
              { value: 'VERIFIED', label: 'Verified (Approve KYC)' },
              { value: 'PENDING', label: 'Pending (Request More Info)' },
              { value: 'REJECTED', label: 'Rejected' },
            ]}
          />
          <div className="space-y-1.5">
            <label htmlFor="kyc-remarks" className="block text-xs font-medium text-ink-secondary">
              Compliance Remarks
            </label>
            <textarea
              id="kyc-remarks"
              rows={3}
              value={kycRemarks}
              onChange={(e) => setKycRemarks(e.target.value)}
              placeholder="Document verification notes for the audit trail..."
              className="w-full p-3 text-sm bg-white border border-border-default rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700"
            />
          </div>
        </form>
      </Modal>

      {/* Edit Profile Modal */}
      {editForm && (
        <Modal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          title="Edit Customer Profile"
          subtitle={`Update borrower details for ${customer.customerNo}`}
          size="lg"
          footer={
            <>
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" form="edit-customer-form">
                Save Changes
              </Button>
            </>
          }
        >
          <form id="edit-customer-form" onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={editForm.fullName}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                required
              />
              <Input
                label="Phone Number"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                required
              />
              <Select
                label="Branch"
                value={editForm.branch}
                onChange={(e) => setEditForm({ ...editForm, branch: e.target.value })}
                options={BRANCH_OPTIONS.map((b) => ({ value: b, label: b }))}
              />
              <Select
                label="Employment Type"
                value={editForm.employmentType}
                onChange={(e) => setEditForm({ ...editForm, employmentType: e.target.value })}
                options={EMPLOYMENT_TYPES.map((t) => ({ value: t, label: t }))}
              />
              <Input
                label="Employer / Entity"
                value={editForm.employer}
                onChange={(e) => setEditForm({ ...editForm, employer: e.target.value })}
              />
              <Input
                label={`Monthly Income (${preferences.currency})`}
                type="number"
                value={editForm.monthlyIncome}
                onChange={(e) => setEditForm({ ...editForm, monthlyIncome: e.target.value })}
                required
              />
              <Input
                label={`Existing Monthly Debt (${preferences.currency})`}
                type="number"
                value={editForm.existingMonthlyDebt}
                onChange={(e) => setEditForm({ ...editForm, existingMonthlyDebt: e.target.value })}
              />
            </div>
            <Input
              label="Address"
              value={editForm.address}
              onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
            />
          </form>
        </Modal>
      )}
    </div>
  );
}
