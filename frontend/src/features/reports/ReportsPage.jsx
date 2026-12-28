import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { useLoans } from '../loans/LoansContext';
import { useCustomers } from '../customers/CustomersContext';
import { useApplications } from '../applications/ApplicationsContext';
import { ANALYTICS_BRANCHES, INITIAL_EXPORTS, REPORT_CATALOG } from '../../mocks/analyticsData';
import { maskNationalId } from '../../mocks/customersData';
import { PageHeader } from '../../components/layout/PageHeader';
import { DataTable } from '../../components/data-display/DataTable';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';

const CATEGORY_TONE = {
  Portfolio: 'bg-navy-100 text-navy-900',
  Risk: 'bg-status-danger-bg text-status-danger',
  Collections: 'bg-status-success-bg text-status-success',
  Compliance: 'bg-status-warning-bg text-status-warning',
  Audit: 'bg-status-info-bg text-status-info',
  'BI & Analytics': 'bg-slate-200 text-ink-primary',
};

function downloadCsv(filename, headers, rows) {
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ReportsPage() {
  const { user } = useAuth();
  const { loans, repayments } = useLoans();
  const { customers } = useCustomers();
  const { applications } = useApplications();

  const [exportsLog, setExportsLog] = useState(INITIAL_EXPORTS);
  const [selectedReport, setSelectedReport] = useState(null);
  const [branch, setBranch] = useState('ALL');
  const [fromDate, setFromDate] = useState('2026-01-01');
  const [toDate, setToDate] = useState('2026-12-26');
  const [format, setFormat] = useState('CSV');
  const [toast, setToast] = useState('');

  const buildReportRows = (reportId, targetBranch) => {
    const matchBranch = (itemBranch) =>
      targetBranch === 'ALL' || itemBranch === targetBranch;

    if (reportId === 'portfolio-summary' || reportId === 'powerbi-export') {
      const data = loans.filter((l) => matchBranch(l.branch));
      return {
        filename: `${reportId}.csv`,
        headers: ['loan_no', 'customer_no', 'product', 'branch', 'principal', 'outstanding', 'rate', 'dpd', 'status'],
        rows: data.map((l) => [
          l.loanNo,
          l.customerNo,
          `"${l.productName}"`,
          `"${l.branch}"`,
          l.principal,
          l.totalOutstanding,
          l.annualRate,
          l.daysPastDue,
          l.status,
        ]),
      };
    }

    if (reportId === 'par-aging') {
      const data = loans.filter((l) => matchBranch(l.branch));
      return {
        filename: 'par-aging-report.csv',
        headers: ['loan_no', 'borrower', 'branch', 'outstanding', 'days_past_due', 'status'],
        rows: data.map((l) => [
          l.loanNo,
          `"${l.customerName}"`,
          `"${l.branch}"`,
          l.totalOutstanding,
          l.daysPastDue,
          l.status,
        ]),
      };
    }

    if (reportId === 'daily-collections') {
      return {
        filename: 'daily-collection-ledger.csv',
        headers: ['receipt_no', 'loan_no', 'borrower', 'date', 'method', 'penalty', 'interest', 'principal', 'amount', 'status'],
        rows: repayments.map((r) => [
          r.receiptNo,
          r.loanNo,
          `"${r.customerName}"`,
          r.paymentDate,
          `"${r.paymentMethod}"`,
          r.allocatedPenalty,
          r.allocatedInterest,
          r.allocatedPrincipal,
          r.amount,
          r.status,
        ]),
      };
    }

    if (reportId === 'customer-kyc') {
      const data = customers.filter((c) => matchBranch(c.branch));
      return {
        filename: 'customer-kyc-register-masked.csv',
        headers: ['customer_no', 'name', 'masked_nic', 'branch', 'income', 'credit_score', 'kyc_status'],
        rows: data.map((c) => [
          c.customerNo,
          `"${c.fullName}"`,
          maskNationalId(c.nationalId),
          `"${c.branch}"`,
          c.monthlyIncome,
          c.creditScore,
          c.kycStatus,
        ]),
      };
    }

    const data = applications.filter((a) => matchBranch(a.branch));
    return {
      filename: 'maker-checker-approval-audit.csv',
      headers: ['application_no', 'borrower', 'product', 'amount', 'dti_pct', 'risk_band', 'maker', 'status'],
      rows: data.map((a) => [
        a.id,
        `"${a.customerName}"`,
        `"${a.productName}"`,
        a.requestedAmount,
        a.dtiRatio,
        a.riskBand,
        `"${a.createdBy.name}"`,
        a.status,
      ]),
    };
  };

  const handleGenerate = (event) => {
    event.preventDefault();
    if (!selectedReport) return;

    const result = buildReportRows(selectedReport.id, branch);
    if (format === 'CSV') {
      downloadCsv(result.filename, result.headers, result.rows);
    } else {
      window.print();
    }

    const entry = {
      id: `EXP-2026-0${92 + exportsLog.length}`,
      reportTitle: selectedReport.title,
      branch: branch === 'ALL' ? 'All Branches' : branch,
      format,
      generatedBy: user.name,
      generatedAt: new Date().toLocaleString('en-GB', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      rows: result.rows.length,
    };

    setExportsLog((prev) => [entry, ...prev]);
    setSelectedReport(null);
    setToast(`Generated ${entry.reportTitle} (${entry.rows} rows, ${entry.format}).`);
    setTimeout(() => setToast(''), 3500);
  };

  const exportColumns = [
    {
      key: 'id',
      label: 'Export ID',
      render: (r) => <span className="font-semibold tabular-nums text-navy-900">{r.id}</span>,
    },
    { key: 'reportTitle', label: 'Report Title', render: (r) => <span className="font-medium">{r.reportTitle}</span> },
    { key: 'branch', label: 'Scope' },
    {
      key: 'format',
      label: 'Format',
      render: (r) => (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-navy-50 text-navy-800 text-xs font-semibold">
          {r.format === 'CSV' ? <FileSpreadsheet className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
          {r.format}
        </span>
      ),
    },
    { key: 'rows', label: 'Rows', align: 'right', render: (r) => <span className="tabular-nums">{r.rows}</span> },
    { key: 'generatedBy', label: 'Generated By' },
    { key: 'generatedAt', label: 'Timestamp', render: (r) => <span className="text-xs text-ink-muted tabular-nums whitespace-nowrap">{r.generatedAt}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Reporting', to: '/reports' }, { label: 'Reports' }]}
        title="Reports Center"
        subtitle="Generate compliance-ready CSV datasets and printable banking statements from live state."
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

      {/* Report Catalog Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {REPORT_CATALOG.map((report) => (
          <Card key={report.id} className="flex flex-col justify-between p-5 hover:shadow-sm transition-shadow">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="w-10 h-10 rounded-lg bg-navy-50 text-navy-700 flex items-center justify-center shrink-0">
                  <FileBarChart2 className="w-5 h-5" />
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${CATEGORY_TONE[report.category] ?? 'bg-slate-100 text-ink-secondary'}`}>
                  {report.category}
                </span>
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-ink-primary">{report.title}</h2>
                <p className="text-xs text-ink-secondary leading-relaxed mt-1">{report.description}</p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-border-default flex items-center justify-between gap-2">
              <span className="text-[11px] text-ink-muted font-medium">
                {report.formats.join(' / ')}
              </span>
              <Button
                size="sm"
                variant="outline"
                iconLeft={Download}
                onClick={() => {
                  setSelectedReport(report);
                  setFormat(report.formats[0]);
                  setBranch('ALL');
                }}
              >
                Generate
              </Button>
            </div>
          </Card>
        ))}
      </section>

      {/* Compliance Notice */}
      <Card padding className="flex items-start gap-3 bg-surface-subtle">
        <ShieldCheck className="w-5 h-5 text-navy-700 shrink-0 mt-0.5" />
        <p className="text-xs text-ink-secondary leading-relaxed">
          All exported customer registers automatically apply <strong className="text-ink-primary">NIC/BR PII masking</strong>.
          Server-side PDF generation (JasperReports / OpenPDF) and immutable export audit logging
          will be wired during the Spring Boot backend phase.
        </p>
      </Card>

      {/* Recent Generated Exports */}
      <Card className="overflow-hidden">
        <CardHeader
          title="Recent Generated Exports"
          subtitle="Session history of downloaded reports and statements"
        />
        <DataTable columns={exportColumns} data={exportsLog} rowKey="id" />
      </Card>

      {/* Generate Report Modal */}
      {selectedReport && (
        <Modal
          open={Boolean(selectedReport)}
          onClose={() => setSelectedReport(null)}
          title={`Generate: ${selectedReport.title}`}
          subtitle="Configure report parameters before downloading."
          size="md"
          footer={
            <>
              <Button variant="outline" onClick={() => setSelectedReport(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                type="submit"
                form="generate-report-form"
                iconLeft={format === 'CSV' ? Download : Printer}
              >
                {format === 'CSV' ? 'Download CSV' : 'Open Print Preview'}
              </Button>
            </>
          }
        >
          <form id="generate-report-form" onSubmit={handleGenerate} className="space-y-4">
            <CardBody className="p-0 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="From Date"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
                <Input
                  label="To Date"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
              <Select
                label="Branch Scope"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                options={ANALYTICS_BRANCHES.map((b) => ({
                  value: b,
                  label: b === 'ALL' ? 'All Branches' : b,
                }))}
              />
              <Select
                label="Output Format"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                options={selectedReport.formats.map((f) => ({ value: f, label: f }))}
              />
            </CardBody>
          </form>
        </Modal>
      )}
    </div>
  );
}
