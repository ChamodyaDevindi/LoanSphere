import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  KeyRound,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { BRANCH_OPTIONS } from '../../mocks/customersData';
import { ROLE_LABEL_MAP, STAFF_ROLES, STAFF_USERS_SEED } from '../../mocks/usersData';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/data-display/StatCard';
import { DataTable } from '../../components/data-display/DataTable';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { Switch } from '../../components/ui/Switch';
import { formatNumber } from '../../lib/formatters';
import { cn } from '../../lib/utils';

const ROLE_TONE_MAP = Object.fromEntries(STAFF_ROLES.map((r) => [r.value, r.badgeTone]));

const EMPTY_USER = {
  name: '',
  email: '',
  roleCode: 'LOAN_OFFICER',
  branch: 'Head Office',
  department: 'Retail Lending',
};

export function UserManagementPage() {
  const [users, setUsers] = useState(STAFF_USERS_SEED);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState('');

  // Create / Edit User Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [form, setForm] = useState(EMPTY_USER);
  const [formError, setFormError] = useState('');

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState(null);

  const metrics = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.active).length;
    const disabled = total - active;
    const distinctRoles = new Set(users.map((u) => u.roleCode)).size;
    return { total, active, disabled, distinctRoles };
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.roleCode !== roleFilter) return false;
      if (statusFilter === 'ACTIVE' && !u.active) return false;
      if (statusFilter === 'DISABLED' && u.active) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.employeeId.toLowerCase().includes(q) ||
        u.branch.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const openCreateModal = () => {
    setEditingUserId(null);
    setForm(EMPTY_USER);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (staff) => {
    setEditingUserId(staff.id);
    setForm({
      name: staff.name,
      email: staff.email,
      roleCode: staff.roleCode,
      branch: staff.branch,
      department: staff.department,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveUser = (event) => {
    event.preventDefault();
    setFormError('');

    const cleanEmail = form.email.trim().toLowerCase();
    if (!form.name.trim() || !cleanEmail) {
      setFormError('Full name and work email are required.');
      return;
    }

    const duplicate = users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.id !== editingUserId
    );
    if (duplicate) {
      setFormError(`Email "${cleanEmail}" is already assigned to ${duplicate.name}.`);
      return;
    }

    if (editingUserId) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUserId
            ? {
                ...u,
                name: form.name.trim(),
                email: cleanEmail,
                roleCode: form.roleCode,
                roleLabel: ROLE_LABEL_MAP[form.roleCode],
                branch: form.branch,
                department: form.department.trim() || u.department,
              }
            : u
        )
      );
      showToast(`Updated role and profile for ${form.name.trim()}.`);
    } else {
      const nextNum = 1075 + users.length;
      const created = {
        id: `usr-${nextNum}`,
        employeeId: `EMP-${nextNum}`,
        name: form.name.trim(),
        email: cleanEmail,
        roleCode: form.roleCode,
        roleLabel: ROLE_LABEL_MAP[form.roleCode],
        branch: form.branch,
        department: form.department.trim() || 'Operations',
        active: true,
        lastLogin: 'Never signed in',
      };
      setUsers((prev) => [created, ...prev]);
      showToast(`Created staff account ${created.employeeId} (${created.roleLabel}).`);
    }

    setModalOpen(false);
  };

  const toggleActive = (staff) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === staff.id ? { ...u, active: !u.active } : u))
    );
    showToast(
      `${staff.name} account ${staff.active ? 'deactivated' : 'reactivated'}.`
    );
  };

  const columns = [
    {
      key: 'name',
      label: 'Staff Member',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[210px]">
          <Avatar name={row.name} size="sm" tone={row.active ? 'navy' : 'slate'} />
          <div className="min-w-0">
            <div className="font-semibold text-ink-primary truncate">{row.name}</div>
            <div className="text-xs text-ink-muted truncate">{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'employeeId',
      label: 'Emp ID',
      render: (row) => (
        <span className="font-mono text-xs font-medium text-ink-secondary whitespace-nowrap">
          {row.employeeId}
        </span>
      ),
    },
    {
      key: 'roleCode',
      label: 'RBAC Role',
      render: (row) => (
        <span
          className={cn(
            'inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap',
            ROLE_TONE_MAP[row.roleCode] ?? 'bg-slate-100 text-ink-secondary'
          )}
        >
          {row.roleLabel}
        </span>
      ),
    },
    {
      key: 'branch',
      label: 'Branch / Dept',
      render: (row) => (
        <div>
          <div className="text-sm text-ink-primary whitespace-nowrap">{row.branch}</div>
          <div className="text-xs text-ink-muted">{row.department}</div>
        </div>
      ),
    },
    {
      key: 'lastLogin',
      label: 'Last Login',
      render: (row) => (
        <span className="text-xs text-ink-muted tabular-nums whitespace-nowrap">
          {row.lastLogin}
        </span>
      ),
    },
    {
      key: 'active',
      label: 'Status',
      render: (row) => (
        <div className="w-20">
          <Switch
            checked={row.active}
            onChange={() => toggleActive(row)}
          />
        </div>
      ),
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
            iconLeft={Edit3}
            onClick={() => openEditModal(row)}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            iconLeft={KeyRound}
            onClick={() => setResetTarget(row)}
            title="Send temporary password reset"
          >
            Reset
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Administration', to: '/users' }, { label: 'User Management' }]}
        title="User Management"
        subtitle="Manage banking staff accounts, role-based access control (RBAC), and branch assignments."
        actions={
          <Button variant="primary" iconLeft={Plus} onClick={openCreateModal}>
            Add Staff User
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
          label="Total Staff Accounts"
          value={formatNumber(metrics.total)}
          icon={Users}
          iconTone="navy"
          caption="Directory headcount"
        />
        <StatCard
          label="Active Accounts"
          value={formatNumber(metrics.active)}
          icon={UserCheck}
          iconTone="success"
          caption="Enabled for sign-in"
        />
        <StatCard
          label="RBAC Roles Active"
          value={formatNumber(metrics.distinctRoles)}
          icon={ShieldCheck}
          iconTone="info"
          caption="Least-privilege tiers"
        />
        <StatCard
          label="Disabled Accounts"
          value={formatNumber(metrics.disabled)}
          icon={UserX}
          iconTone={metrics.disabled > 0 ? 'warning' : 'navy'}
          caption="Access suspended"
        />
      </section>

      {/* Filters + Table */}
      <Card className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border-default flex flex-col lg:flex-row gap-3">
          <div className="flex-1">
            <Input
              iconLeft={Search}
              placeholder="Search by name, email, employee ID, or branch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Roles' },
                ...STAFF_ROLES.map((r) => ({ value: r.value, label: r.label })),
              ]}
              aria-label="Filter by role"
              className="w-full sm:w-48"
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Statuses' },
                { value: 'ACTIVE', label: 'Active Only' },
                { value: 'DISABLED', label: 'Disabled Only' },
              ]}
              aria-label="Filter by status"
              className="w-full sm:w-40"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          rowKey="id"
          emptyTitle="No staff accounts found"
          emptyDescription="Adjust your search keyword, role, or account status filter."
        />
      </Card>

      {/* Create / Edit Staff Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUserId ? 'Edit Staff Account & Role' : 'Create Staff Account'}
        subtitle="Role permissions are enforced via Spring Security @PreAuthorize in the backend."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="staff-user-form">
              {editingUserId ? 'Save Changes' : 'Create Account'}
            </Button>
          </>
        }
      >
        <form id="staff-user-form" onSubmit={handleSaveUser} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg bg-status-danger-bg border border-red-200 text-xs font-medium text-status-danger"
            >
              {formError}
            </div>
          )}

          <Input
            label="Full Name *"
            placeholder="e.g., Kavindi Perera"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Work Email *"
            type="email"
            placeholder="name@loansphere.lk"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <Select
            label="RBAC Role *"
            value={form.roleCode}
            onChange={(e) => setForm({ ...form, roleCode: e.target.value })}
            options={STAFF_ROLES.map((r) => ({ value: r.value, label: r.label }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Branch"
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
              options={BRANCH_OPTIONS.map((b) => ({ value: b, label: b }))}
            />
            <Input
              label="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Reset Password Policy Modal */}
      {resetTarget && (
        <Modal
          open={Boolean(resetTarget)}
          onClose={() => setResetTarget(null)}
          title="Initiate Password Reset"
          subtitle={`Account: ${resetTarget.name} (${resetTarget.employeeId})`}
          size="sm"
          footer={
            <>
              <Button variant="outline" onClick={() => setResetTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const name = resetTarget.name;
                  setResetTarget(null);
                  showToast(`Temporary reset link queued for ${name} (audit logged).`);
                }}
              >
                Send Reset Link
              </Button>
            </>
          }
        >
          <p className="text-sm text-ink-secondary leading-relaxed">
            This will revoke active refresh tokens for{' '}
            <strong className="text-ink-primary">{resetTarget.email}</strong> and require a password
            change on next sign-in. Action will be recorded in <code className="text-xs">audit_logs</code>.
          </p>
        </Modal>
      )}
    </div>
  );
}
