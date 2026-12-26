import { Link } from 'react-router-dom';
import { Card, CardHeader } from '../../components/ui/Card';
import { DataTable } from '../../components/data-display/DataTable';
import { StatusBadge } from '../../components/data-display/StatusBadge';
import { PENDING_APPROVALS } from '../../mocks/dashboardData';
import { formatCurrency } from '../../lib/formatters';

const COLUMNS = [
  {
    key: 'id',
    label: 'Application',
    render: (row) => (
      <div>
        <div className="font-semibold tabular-nums text-navy-900">{row.id}</div>
        <div className="text-xs text-ink-muted">{row.product}</div>
      </div>
    ),
  },
  {
    key: 'customerName',
    label: 'Customer',
    render: (row) => <span className="font-medium text-ink-primary whitespace-nowrap">{row.customerName}</span>,
  },
  {
    key: 'amount',
    label: 'Amount',
    align: 'right',
    render: (row) => (
      <span className="font-semibold tabular-nums whitespace-nowrap">
        {formatCurrency(row.amount)}
      </span>
    ),
  },
  {
    key: 'riskBand',
    label: 'Risk',
    render: (row) => <StatusBadge status={row.riskBand} />,
  },
  {
    key: 'action',
    label: 'Action',
    align: 'right',
    render: () => (
      <Link
        to="/approvals"
        className="text-xs font-semibold text-navy-700 hover:text-navy-900 hover:underline whitespace-nowrap"
      >
        Review
      </Link>
    ),
  },
];

export function PendingApprovalsCard() {
  return (
    <Card className="h-full overflow-hidden">
      <CardHeader
        title="Pending Approval Queue"
        subtitle="Maker-Checker verification required before disbursement"
        action={
          <Link
            to="/approvals"
            className="text-xs font-semibold text-navy-700 hover:text-navy-900 hover:underline"
          >
            View all 14 →
          </Link>
        }
      />
      <DataTable columns={COLUMNS} data={PENDING_APPROVALS} rowKey="id" />
    </Card>
  );
}
