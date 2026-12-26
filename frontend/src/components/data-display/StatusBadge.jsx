import { cn } from '../../lib/utils';

const STATUS_MAP = {
  ACTIVE: { label: 'Active', className: 'bg-status-success-bg text-status-success', dot: 'bg-status-success' },
  APPROVED: { label: 'Approved', className: 'bg-status-success-bg text-status-success', dot: 'bg-status-success' },
  PAID: { label: 'Paid', className: 'bg-status-success-bg text-status-success', dot: 'bg-status-success' },
  POSTED: { label: 'Posted', className: 'bg-status-success-bg text-status-success', dot: 'bg-status-success' },
  VERIFIED: { label: 'Verified', className: 'bg-status-success-bg text-status-success', dot: 'bg-status-success' },
  LOW: { label: 'Low Risk', className: 'bg-status-success-bg text-status-success', dot: 'bg-status-success' },

  PENDING: { label: 'Pending', className: 'bg-status-warning-bg text-status-warning', dot: 'bg-status-warning' },
  UNDER_REVIEW: { label: 'Under Review', className: 'bg-status-warning-bg text-status-warning', dot: 'bg-status-warning' },
  PARTIAL: { label: 'Partial', className: 'bg-status-warning-bg text-status-warning', dot: 'bg-status-warning' },
  MEDIUM: { label: 'Medium Risk', className: 'bg-status-warning-bg text-status-warning', dot: 'bg-status-warning' },

  REJECTED: { label: 'Rejected', className: 'bg-status-danger-bg text-status-danger', dot: 'bg-status-danger' },
  DELINQUENT: { label: 'Delinquent', className: 'bg-status-danger-bg text-status-danger', dot: 'bg-status-danger' },
  OVERDUE: { label: 'Overdue', className: 'bg-status-danger-bg text-status-danger', dot: 'bg-status-danger' },
  REVERSED: { label: 'Reversed', className: 'bg-status-danger-bg text-status-danger', dot: 'bg-status-danger' },
  REVERSAL: { label: 'Reversal Entry', className: 'bg-red-100 text-red-800', dot: 'bg-red-700' },
  HIGH: { label: 'High Risk', className: 'bg-status-danger-bg text-status-danger', dot: 'bg-status-danger' },

  DISBURSED: { label: 'Disbursed', className: 'bg-status-info-bg text-status-info', dot: 'bg-status-info' },
  SUBMITTED: { label: 'Submitted', className: 'bg-status-info-bg text-status-info', dot: 'bg-status-info' },
  DUE: { label: 'Due Next', className: 'bg-status-info-bg text-status-info', dot: 'bg-status-info' },
  UPCOMING: { label: 'Upcoming', className: 'bg-status-neutral-bg text-status-neutral', dot: 'bg-slate-400' },

  DRAFT: { label: 'Draft', className: 'bg-status-neutral-bg text-status-neutral', dot: 'bg-slate-400' },
  CLOSED: { label: 'Closed', className: 'bg-status-neutral-bg text-status-neutral', dot: 'bg-slate-400' },
  CANCELLED: { label: 'Cancelled', className: 'bg-status-neutral-bg text-status-neutral', dot: 'bg-slate-400' },
};

export function StatusBadge({ status, label, showDot = false, className = '' }) {
  const key = String(status ?? '').toUpperCase();
  const config = STATUS_MAP[key] ?? {
    label: status || 'Unknown',
    className: 'bg-status-neutral-bg text-status-neutral',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap',
        config.className,
        className
      )}
    >
      {showDot && <span className={cn('w-1.5 h-1.5 rounded-full', config.dot)} aria-hidden="true" />}
      {label ?? config.label}
    </span>
  );
}
