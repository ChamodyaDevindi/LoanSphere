import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useApplications } from '../applications/ApplicationsContext';
import { useAuth } from '../../app/AuthProvider';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/data-display/StatCard';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/feedback/EmptyState';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
} from '../../lib/formatters';
import { cn } from '../../lib/utils';

export function LoanApprovalsPage() {
  const [searchParams] = useSearchParams();
  const { pendingQueue, decideApplication } = useApplications();
  const { user, preferences } = useAuth();

  const initialId = searchParams.get('id');
  const [selectedId, setSelectedId] = useState(initialId || pendingQueue[0]?.id || null);
  const [approvedAmount, setApprovedAmount] = useState('');
  const [approvedRate, setApprovedRate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const selectedApp = useMemo(
    () => pendingQueue.find((a) => a.id === selectedId) ?? pendingQueue[0] ?? null,
    [pendingQueue, selectedId]
  );

  useEffect(() => {
    if (selectedApp) {
      setApprovedAmount(String(selectedApp.requestedAmount));
      setApprovedRate(String(selectedApp.annualRate));
      setRemarks('');
      setError('');
    }
  }, [selectedApp]);

  const totalPendingExposure = pendingQueue.reduce((sum, a) => sum + a.requestedAmount, 0);
  const highRiskCount = pendingQueue.filter((a) => a.riskBand === 'HIGH').length;
  const isMakerSameAsChecker =
    selectedApp && selectedApp.createdBy.email.toLowerCase() === user.email.toLowerCase();

  const handleDecision = (decision) => {
    if (!selectedApp) return;
    setError('');

    try {
      decideApplication(selectedApp.id, {
        decision,
        approvedAmount: Number(approvedAmount) || selectedApp.requestedAmount,
        approvedRate: Number(approvedRate) || selectedApp.annualRate,
        remarks,
        decidedBy: user,
      });
      setToast(`Application ${selectedApp.id} marked as ${decision}.`);
      setTimeout(() => setToast(''), 3600);
      setRemarks('');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Lending', to: '/applications' }, { label: 'Loan Approvals' }]}
        title="Loan Approval Management"
        subtitle="Underwriter review queue with enforced Maker-Checker segregation of duties."
        actions={
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-100 text-navy-900 text-xs font-semibold">
            <UserCheck className="w-3.5 h-3.5" />
            Reviewer: {user.name} ({user.role})
          </span>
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

      {/* Queue Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Awaiting Decision"
          value={formatNumber(pendingQueue.length)}
          icon={Clock3}
          iconTone="warning"
          caption="Pending & under review"
        />
        <StatCard
          label="Total Pending Exposure"
          value={formatCompactCurrency(totalPendingExposure, preferences.currency)}
          icon={ShieldCheck}
          iconTone="navy"
          caption="Gross requested principal"
        />
        <StatCard
          label="High Risk Flagged"
          value={formatNumber(highRiskCount)}
          icon={AlertTriangle}
          iconTone={highRiskCount > 0 ? 'danger' : 'success'}
          caption="DTI >= 45% or score < 600"
        />
      </section>

      {pendingQueue.length === 0 ? (
        <Card padding className="py-12">
          <EmptyState
            icon={CheckCircle2}
            title="Approval queue is clear"
            description="All submitted loan applications have been reviewed and decided."
            action={
              <Link to="/applications">
                <Button variant="outline">Go to Loan Applications</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left Queue List */}
          <div className="xl:col-span-4 space-y-3">
            <Card className="overflow-hidden">
              <CardHeader
                title={`Pending Queue (${pendingQueue.length})`}
                subtitle="Select an application to assess"
              />
              <ul className="divide-y divide-border-default max-h-[640px] overflow-y-auto scrollbar-thin">
                {pendingQueue.map((app) => {
                  const isSelected = selectedApp?.id === app.id;
                  const ownMaker = app.createdBy.email.toLowerCase() === user.email.toLowerCase();
                  return (
                    <li key={app.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(app.id)}
                        className={cn(
                          'w-full text-left p-4 transition-colors cursor-pointer border-l-4',
                          isSelected
                            ? 'bg-navy-50 border-l-navy-900'
                            : 'bg-white border-l-transparent hover:bg-surface-subtle'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold tabular-nums text-navy-900">
                            {app.id}
                          </span>
                          <StatusBadge status={app.riskBand} />
                        </div>

                        <div className="mt-1 font-semibold text-sm text-ink-primary truncate">
                          {app.customerName}
                        </div>
                        <div className="text-xs text-ink-muted mt-0.5">{app.productName}</div>

                        <div className="mt-2.5 flex items-center justify-between text-xs tabular-nums">
                          <span className="font-semibold text-ink-primary">
                            {formatCurrency(app.requestedAmount, preferences.currency)}
                          </span>
                          <span className="text-ink-muted">DTI {formatPercent(app.dtiRatio)}</span>
                        </div>

                        {ownMaker && (
                          <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-status-warning">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            You originated this (SoD lock)
                          </div>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>

          {/* Right Underwriting Decision Panel */}
          {selectedApp && (
            <div className="xl:col-span-8 space-y-5">
              <Card>
                <CardHeader
                  title={`${selectedApp.id} — ${selectedApp.customerName}`}
                  subtitle={`${selectedApp.productName} • ${selectedApp.branch} • Submitted ${formatDate(selectedApp.submittedDate)}`}
                  action={<StatusBadge status={selectedApp.status} showDot />}
                />
                <CardBody className="space-y-6">
                  {/* Maker-Checker Control Banner */}
                  {isMakerSameAsChecker ? (
                    <div
                      role="alert"
                      className="flex items-start gap-3 p-4 rounded-xl bg-status-warning-bg border border-amber-200 text-xs text-status-warning"
                    >
                      <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-sm">
                          Segregation of Duties Enforced (Maker = Checker)
                        </div>
                        <p className="mt-0.5 leading-relaxed">
                          You ({user.name}) originated this application. Under banking control
                          policy, a different Credit Manager must approve or reject it. Use{' '}
                          <Link to="/login" className="underline font-semibold">
                            Quick Demo Role Sign-In
                          </Link>{' '}
                          to switch to <strong>Credit Manager</strong> and test the decision flow.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-status-success-bg border border-emerald-200 text-xs font-medium text-status-success">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>
                        Maker-Checker check passed — originated by{' '}
                        <strong>{selectedApp.createdBy.name}</strong> ({selectedApp.createdBy.role}).
                      </span>
                    </div>
                  )}

                  {/* Credit Assessment Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-3.5 rounded-lg bg-surface-subtle border border-border-default">
                      <div className="text-[11px] uppercase tracking-wider font-semibold text-ink-muted">
                        Monthly Income
                      </div>
                      <div className="mt-1 font-bold text-sm tabular-nums text-ink-primary">
                        {formatCurrency(selectedApp.monthlyIncome, preferences.currency)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-surface-subtle border border-border-default">
                      <div className="text-[11px] uppercase tracking-wider font-semibold text-ink-muted">
                        Existing Debt
                      </div>
                      <div className="mt-1 font-bold text-sm tabular-nums text-ink-primary">
                        {formatCurrency(selectedApp.existingMonthlyDebt, preferences.currency)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-surface-subtle border border-border-default">
                      <div className="text-[11px] uppercase tracking-wider font-semibold text-ink-muted">
                        Proposed EMI
                      </div>
                      <div className="mt-1 font-bold text-sm tabular-nums text-navy-900">
                        {formatCurrency(selectedApp.calculatedEmi, preferences.currency)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-surface-subtle border border-border-default">
                      <div className="text-[11px] uppercase tracking-wider font-semibold text-ink-muted">
                        Credit Score
                      </div>
                      <div className="mt-1 font-bold text-sm tabular-nums text-ink-primary">
                        {selectedApp.creditScore} / 850
                      </div>
                    </div>
                  </div>

                  {/* DTI Bar & Purpose */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-border-default space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-ink-secondary">
                          Projected Debt-to-Income (DTI)
                        </span>
                        <span
                          className={cn(
                            'font-bold tabular-nums',
                            selectedApp.dtiRatio >= 45
                              ? 'text-status-danger'
                              : selectedApp.dtiRatio >= 35
                                ? 'text-status-warning'
                                : 'text-status-success'
                          )}
                        >
                          {formatPercent(selectedApp.dtiRatio)}
                        </span>
                      </div>
                      <div className="relative h-2.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full',
                            selectedApp.dtiRatio >= 45
                              ? 'bg-status-danger'
                              : selectedApp.dtiRatio >= 35
                                ? 'bg-status-warning'
                                : 'bg-status-success'
                          )}
                          style={{ width: `${Math.min(100, selectedApp.dtiRatio)}%` }}
                        />
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-navy-950"
                          style={{ left: '45%' }}
                          title="45% policy threshold"
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-ink-muted">
                        <span>0%</span>
                        <span>45% max policy cap</span>
                        <span>100%</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-border-default">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink-secondary">Loan Purpose</span>
                        <Link
                          to={`/customers/${selectedApp.customerId}`}
                          className="text-xs font-semibold text-navy-700 hover:underline"
                        >
                          View Borrower →
                        </Link>
                      </div>
                      <p className="text-sm text-ink-primary mt-1.5 leading-relaxed">
                        {selectedApp.purpose}
                      </p>
                    </div>
                  </div>

                  {/* Decision Form */}
                  <div className="pt-4 border-t border-border-default space-y-4">
                    <h3 className="text-sm font-semibold text-ink-primary">Record Credit Decision</h3>

                    {error && (
                      <div
                        role="alert"
                        className="px-3.5 py-2.5 rounded-lg bg-status-danger-bg border border-red-200 text-xs font-medium text-status-danger"
                      >
                        {error}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label={`Approved Amount (${preferences.currency})`}
                        type="number"
                        value={approvedAmount}
                        onChange={(e) => setApprovedAmount(e.target.value)}
                        disabled={isMakerSameAsChecker}
                      />
                      <Input
                        label="Approved Annual Rate (%)"
                        type="number"
                        step="0.25"
                        value={approvedRate}
                        onChange={(e) => setApprovedRate(e.target.value)}
                        disabled={isMakerSameAsChecker}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="decision-remarks"
                        className="block text-xs font-medium text-ink-secondary"
                      >
                        Underwriting Remarks (Mandatory for Audit Trail) *
                      </label>
                      <textarea
                        id="decision-remarks"
                        rows={3}
                        disabled={isMakerSameAsChecker}
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Summarize risk mitigation, collateral checks, or decline reason..."
                        className="w-full p-3 text-sm bg-white border border-border-default rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-700/20 focus:border-navy-700 disabled:bg-surface-subtle disabled:cursor-not-allowed"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2.5">
                      <Button
                        variant="danger"
                        iconLeft={XCircle}
                        disabled={isMakerSameAsChecker}
                        onClick={() => handleDecision('REJECTED')}
                      >
                        Reject Application
                      </Button>
                      <Button
                        variant="primary"
                        iconLeft={CheckCircle2}
                        disabled={isMakerSameAsChecker}
                        onClick={() => handleDecision('APPROVED')}
                      >
                        Approve Application
                      </Button>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Decision Audit Trail */}
              <Card>
                <CardHeader title="Decision & Workflow Audit Trail" />
                <CardBody>
                  <ul className="space-y-3">
                    {selectedApp.decisions.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-4 pb-3 border-b border-border-default last:border-b-0 last:pb-0"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={item.decision} />
                            <span className="text-xs font-semibold text-ink-primary">
                              {item.by}
                            </span>
                            <span className="text-xs text-ink-muted">({item.role})</span>
                          </div>
                          <p className="text-xs text-ink-secondary leading-relaxed mt-1">
                            {item.remarks}
                          </p>
                        </div>
                        <span className="text-[11px] text-ink-muted tabular-nums whitespace-nowrap shrink-0">
                          {item.date}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

