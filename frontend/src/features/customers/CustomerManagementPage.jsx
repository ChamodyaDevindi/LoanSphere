import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  EyeOff,
  Gauge,
  Plus,
  Search,
  Users,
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
import { StatCard } from '../../components/data-display/StatCard';
import { DataTable } from '../../components/data-display/DataTable';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { formatCurrency, formatNumber } from '../../lib/formatters';
import { cn } from '../../lib/utils';

const KYC_TABS = [
  { id: 'ALL', label: 'All Customers' },
  { id: 'VERIFIED', label: 'KYC Verified' },
  { id: 'PENDING', label: 'Pending KYC' },
  { id: 'REJECTED', label: 'Rejected' },
];

const PAGE_SIZE = 6;

const EMPTY_FORM = {
  fullName: '',
  nationalId: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  address: '',
  branch: 'Head Office',
  employmentType: 'Salaried - Private',
  employer: '',
  monthlyIncome: '',
  existingMonthlyDebt: '0',
};

export function CustomerManagementPage() {
  const navigate = useNavigate();
  const { customers, addCustomer } = useCustomers();
  const { preferences } = useAuth();

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [kycFilter, setKycFilter] = useState('ALL');
  const [revealNic, setRevealNic] = useState(false);
  const [sortBy, setSortBy] = useState('fullName');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  // Add Customer Modal state
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  const metrics = useMemo(() => {
    const total = customers.length;
    const verified = customers.filter((c) => c.kycStatus === 'VERIFIED').length;
    const pending = customers.filter((c) => c.kycStatus === 'PENDING').length;
    const avgScore =
      total > 0
        ? Math.round(customers.reduce((sum, c) => sum + (c.creditScore || 0), 0) / total)
        : 0;
    return { total, verified, pending, avgScore };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (branchFilter !== 'ALL' && c.branch !== branchFilter) return false;
      if (kycFilter !== 'ALL' && c.kycStatus !== kycFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.customerNo.toLowerCase().includes(q) ||
        c.nationalId.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    });

    const sorted = [...list].sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      let cmp = 0;
      if (typeof av === 'number' && typeof bv === 'number') cmp = av - bv;
      else cmp = String(av ?? '').localeCompare(String(bv ?? ''));
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [customers, search, branchFilter, kycFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (columnKey) => {
    if (sortBy === columnKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortDir('asc');
    }
  };

  const handleExportCsv = () => {
    const headers = ['Customer No', 'Name', 'Masked NIC', 'Branch', 'Income', 'Credit Score', 'KYC Status'];
    const rows = filtered.map((c) => [
      c.customerNo,
      `"${c.fullName}"`,
      maskNationalId(c.nationalId),
      `"${c.branch}"`,
      c.monthlyIncome,
      c.creditScore,
      c.kycStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'loansphere-customers-masked.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateCustomer = (event) => {
    event.preventDefault();
    setFormError('');

    if (!form.fullName.trim() || !form.nationalId.trim() || !form.email.trim()) {
      setFormError('Full name, NIC/BR number, and email address are required.');
      return;
    }
    if (Number(form.monthlyIncome) <= 0) {
      setFormError('Monthly income must be greater than zero.');
      return;
    }

    try {
      const created = addCustomer(form);
      setAddOpen(false);
      setForm(EMPTY_FORM);
      setPage(1);
      setToast(`${created.fullName} (${created.customerNo}) onboarded with Pending KYC status.`);
      setTimeout(() => setToast(''), 3500);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const columns = [
    {
      key: 'fullName',
      label: 'Customer',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <Avatar name={row.fullName} size="sm" tone="soft" />
          <div className="min-w-0">
            <div className="font-semibold text-ink-primary truncate">{row.fullName}</div>
            <div className="text-xs text-ink-muted tabular-nums">{row.customerNo}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'nationalId',
      label: 'NIC / BR No',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-ink-secondary whitespace-nowrap">
          {revealNic ? row.nationalId : maskNationalId(row.nationalId)}
        </span>
      ),
    },
    {
      key: 'branch',
      label: 'Branch',
      sortable: true,
      render: (row) => <span className="text-sm text-ink-secondary whitespace-nowrap">{row.branch}</span>,
    },
    {
      key: 'monthlyIncome',
      label: 'Monthly Income',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-semibold tabular-nums whitespace-nowrap">
          {formatCurrency(row.monthlyIncome, preferences.currency)}
        </span>
      ),
    },
    {
      key: 'creditScore',
      label: 'Credit Score',
      sortable: true,
      render: (row) => {
        const band = getCreditBand(row.creditScore);
        return (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="font-semibold tabular-nums text-sm text-ink-primary">
              {row.creditScore}
            </span>
            <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold', band.className)}>
              {band.label}
            </span>
          </div>
        );
      },
    },
    {
      key: 'kycStatus',
      label: 'KYC Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.kycStatus} showDot />,
    },
    {
      key: 'loans',
      label: 'Loans',
      align: 'center',
      render: (row) => (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-navy-50 text-navy-800 text-xs font-semibold tabular-nums">
          {row.loans?.length ?? 0}
        </span>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      align: 'right',
      render: (row) => (
        <Link
          to={`/customers/${row.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-xs font-semibold text-navy-700 hover:text-navy-900 hover:underline whitespace-nowrap"
        >
          View Profile
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Customers', to: '/customers' }, { label: 'Customer Management' }]}
        title="Customer Management"
        subtitle="Onboard borrowers, review KYC verification status, and inspect credit profiles."
        actions={
          <>
            <Button variant="outline" iconLeft={Download} onClick={handleExportCsv}>
              Export CSV
            </Button>
            <Button variant="primary" iconLeft={Plus} onClick={() => setAddOpen(true)}>
              New Customer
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

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Customers"
          value={formatNumber(metrics.total)}
          icon={Users}
          iconTone="navy"
          caption="Active borrower directory"
        />
        <StatCard
          label="KYC Verified"
          value={formatNumber(metrics.verified)}
          icon={CheckCircle2}
          iconTone="success"
          caption={`${metrics.total > 0 ? Math.round((metrics.verified / metrics.total) * 100) : 0}% verified`}
        />
        <StatCard
          label="Pending KYC"
          value={formatNumber(metrics.pending)}
          icon={Clock3}
          iconTone="warning"
          caption="Awaiting officer review"
        />
        <StatCard
          label="Avg Credit Score"
          value={formatNumber(metrics.avgScore)}
          icon={Gauge}
          iconTone="info"
          caption="Scale 300 – 850"
        />
      </section>

      {/* Filter Bar + Table */}
      <Card className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border-default space-y-4">
          {/* Status Pill Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin pb-0.5">
              {KYC_TABS.map((tab) => {
                const isActive = kycFilter === tab.id;
                const count =
                  tab.id === 'ALL'
                    ? customers.length
                    : customers.filter((c) => c.kycStatus === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setKycFilter(tab.id);
                      setPage(1);
                    }}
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
                        'px-1.5 py-0.2 rounded-full text-[11px] tabular-nums',
                        isActive ? 'bg-white/20 text-white' : 'bg-white text-ink-muted'
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setRevealNic((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700 hover:text-navy-900 cursor-pointer"
            >
              {revealNic ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {revealNic ? 'Mask NIC/BR' : 'Reveal NIC/BR'}
            </button>
          </div>

          {/* Search & Branch Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                iconLeft={Search}
                placeholder="Search by customer name, customer no, NIC/BR, or email..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="w-full sm:w-52">
              <Select
                value={branchFilter}
                onChange={(e) => {
                  setBranchFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'ALL', label: 'All Branches' },
                  ...BRANCH_OPTIONS.map((b) => ({ value: b, label: b })),
                ]}
                aria-label="Filter by branch"
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={paginatedRows}
          rowKey="id"
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={handleSort}
          onRowClick={(row) => navigate(`/customers/${row.id}`)}
          emptyTitle="No matching customers"
          emptyDescription="Adjust your search keyword, branch, or KYC filter to view borrowers."
          pagination={
            filtered.length > 0
              ? {
                  page: safePage,
                  totalPages,
                  total: filtered.length,
                  from: (safePage - 1) * PAGE_SIZE + 1,
                  to: Math.min(safePage * PAGE_SIZE, filtered.length),
                  onPageChange: setPage,
                }
              : undefined
          }
        />
      </Card>

      {/* Add Customer Modal */}
      <Modal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setFormError('');
        }}
        title="Onboard New Customer"
        subtitle="New borrower records start in Pending KYC status for verification."
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setAddOpen(false);
                setFormError('');
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="add-customer-form">
              Create Customer
            </Button>
          </>
        }
      >
        <form id="add-customer-form" onSubmit={handleCreateCustomer} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg bg-status-danger-bg border border-red-200 text-xs font-medium text-status-danger"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name / Business Name *"
              placeholder="e.g., Kavinda Perera"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
            <Input
              label="NIC / Business Reg No *"
              placeholder="e.g., 199512304567"
              value={form.nationalId}
              onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
              required
            />
            <Input
              label="Email Address *"
              type="email"
              placeholder="borrower@example.lk"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <Input
              label="Phone Number *"
              placeholder="+94 77 123 4567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
            <Select
              label="Branch"
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
              options={BRANCH_OPTIONS.map((b) => ({ value: b, label: b }))}
            />
            <Select
              label="Employment Type"
              value={form.employmentType}
              onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
              options={EMPLOYMENT_TYPES.map((t) => ({ value: t, label: t }))}
            />
            <Input
              label="Employer / Business"
              placeholder="Company name"
              value={form.employer}
              onChange={(e) => setForm({ ...form, employer: e.target.value })}
            />
            <Input
              label="Date of Birth"
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
            />
            <Input
              label={`Monthly Income (${preferences.currency}) *`}
              type="number"
              min="1"
              placeholder="250000"
              value={form.monthlyIncome}
              onChange={(e) => setForm({ ...form, monthlyIncome: e.target.value })}
              required
            />
            <Input
              label={`Existing Monthly Debt (${preferences.currency})`}
              type="number"
              min="0"
              placeholder="0"
              value={form.existingMonthlyDebt}
              onChange={(e) => setForm({ ...form, existingMonthlyDebt: e.target.value })}
            />
          </div>

          <Input
            label="Residential / Registered Address"
            placeholder="Street address, city"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </form>
      </Modal>
    </div>
  );
}
