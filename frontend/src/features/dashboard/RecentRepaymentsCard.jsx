import { Link } from 'react-router-dom';
import { Card, CardHeader } from '../../components/ui/Card';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { RECENT_REPAYMENTS } from '../../mocks/dashboardData';
import { formatCurrency } from '../../lib/formatters';
import { cn } from '../../lib/utils';

export function RecentRepaymentsCard() {
  return (
    <Card className="h-full overflow-hidden">
      <CardHeader
        title="Recent Repayments"
        subtitle="Latest posted receipts & reversals"
        action={
          <Link
            to="/repayments"
            className="text-xs font-semibold text-navy-700 hover:text-navy-900 hover:underline"
          >
            View ledger →
          </Link>
        }
      />

      <ul className="divide-y divide-border-default">
        {RECENT_REPAYMENTS.map((payment) => {
          const isReversed = payment.status === 'REVERSED';
          return (
            <li
              key={payment.receiptNo}
              className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-subtle transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-ink-primary truncate">
                    {payment.customerName}
                  </span>
                  {isReversed && <StatusBadge status="REVERSED" />}
                </div>
                <div className="text-xs text-ink-muted tabular-nums mt-0.5 truncate">
                  {payment.receiptNo} &bull; {payment.method} &bull; {payment.time}
                </div>
              </div>

              <div className="text-right shrink-0">
                <div
                  className={cn(
                    'text-sm font-semibold tabular-nums',
                    isReversed ? 'text-status-danger line-through' : 'text-status-success'
                  )}
                >
                  {isReversed ? '' : '+'}
                  {formatCurrency(payment.amount)}
                </div>
                <div className="text-xs text-ink-muted tabular-nums">{payment.loanNo}</div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
