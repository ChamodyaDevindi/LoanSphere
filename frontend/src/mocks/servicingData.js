import { calculateEmi, generateAmortizationSchedule } from '../lib/loanMath';

function summarizeBalances(schedules) {
  const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
  const outstandingPrincipal = round2(
    schedules.reduce((s, r) => s + Math.max(0, r.principalDue - r.principalPaid), 0)
  );
  const outstandingInterest = round2(
    schedules.reduce((s, r) => s + Math.max(0, r.interestDue - r.interestPaid), 0)
  );
  const outstandingPenalty = round2(
    schedules.reduce((s, r) => s + Math.max(0, r.penaltyDue - r.penaltyPaid), 0)
  );
  const nextUnpaid = schedules.find((r) => r.status !== 'PAID') ?? null;

  return {
    outstandingPrincipal,
    outstandingInterest,
    outstandingPenalty,
    totalOutstanding: round2(outstandingPrincipal + outstandingInterest + outstandingPenalty),
    nextDueDate: nextUnpaid?.dueDate ?? null,
    paidCount: schedules.filter((r) => r.status === 'PAID').length,
  };
}

function buildSeedLoan(config) {
  const { emi } = calculateEmi({
    principal: config.principal,
    annualRatePercent: config.annualRate,
    tenureMonths: config.tenureMonths,
    interestMethod: config.interestMethod,
  });

  const schedules = generateAmortizationSchedule({
    principal: config.principal,
    annualRatePercent: config.annualRate,
    tenureMonths: config.tenureMonths,
    interestMethod: config.interestMethod,
    startDate: config.disbursedDate,
    paidInstallments: config.paidInstallments,
    partialPaid: config.partialPaid ?? null,
    overduePenalties: config.overduePenalties ?? {},
  });

  const summary = summarizeBalances(schedules);
  const status =
    summary.totalOutstanding <= 0
      ? 'CLOSED'
      : config.daysPastDue > 0
        ? 'DELINQUENT'
        : 'ACTIVE';

  return {
    id: config.loanNo,
    loanNo: config.loanNo,
    applicationId: config.applicationId,
    customerId: config.customerId,
    customerName: config.customerName,
    customerNo: config.customerNo,
    productCode: config.productCode,
    productName: config.productName,
    interestMethod: config.interestMethod,
    annualRate: config.annualRate,
    principal: config.principal,
    tenureMonths: config.tenureMonths,
    emiAmount: Math.round(emi * 100) / 100,
    disbursedDate: config.disbursedDate,
    branch: config.branch,
    daysPastDue: config.daysPastDue,
    status,
    schedules,
    ...summary,
  };
}

export const LOANS_SEED = [
  buildSeedLoan({
    loanNo: 'LN-000845',
    applicationId: 'APP-2024-0188',
    customerId: 'cust-1001',
    customerName: 'Nimal Fernando',
    customerNo: 'CUST-10024',
    productCode: 'AF-01',
    productName: 'Auto Finance',
    interestMethod: 'REDUCING_BALANCE',
    annualRate: 14.5,
    principal: 4200000,
    tenureMonths: 36,
    disbursedDate: '2025-10-05',
    branch: 'Head Office',
    daysPastDue: 0,
    paidInstallments: 14,
  }),
  buildSeedLoan({
    loanNo: 'LN-000623',
    applicationId: 'APP-2025-0211',
    customerId: 'cust-1003',
    customerName: 'Apex Traders (SME)',
    customerNo: 'CUST-10031',
    productCode: 'SME-01',
    productName: 'SME Working Capital',
    interestMethod: 'REDUCING_BALANCE',
    annualRate: 16.25,
    principal: 8500000,
    tenureMonths: 24,
    disbursedDate: '2026-01-28',
    branch: 'Colombo Fort',
    daysPastDue: 28,
    paidInstallments: 9,
    overduePenalties: { 10: 12500 },
  }),
  buildSeedLoan({
    loanNo: 'LN-000971',
    applicationId: 'APP-2025-0315',
    customerId: 'cust-1005',
    customerName: 'Sanduni Rathnayake',
    customerNo: 'CUST-10042',
    productCode: 'PL-01',
    productName: 'Personal Loan',
    interestMethod: 'REDUCING_BALANCE',
    annualRate: 14.0,
    principal: 3200000,
    tenureMonths: 36,
    disbursedDate: '2026-01-01',
    branch: 'Negombo',
    daysPastDue: 0,
    paidInstallments: 11,
    partialPaid: { installmentNo: 12, penaltyPaid: 0, interestPaid: 28000, principalPaid: 14000 },
  }),
  buildSeedLoan({
    loanNo: 'LN-001092',
    applicationId: 'APP-2025-0340',
    customerId: 'cust-1004',
    customerName: 'Chamara Wijesinghe',
    customerNo: 'CUST-10038',
    productCode: 'PL-01',
    productName: 'Personal Loan',
    interestMethod: 'REDUCING_BALANCE',
    annualRate: 13.75,
    principal: 1500000,
    tenureMonths: 24,
    disbursedDate: '2026-03-12',
    branch: 'Galle Branch',
    daysPastDue: 0,
    paidInstallments: 9,
  }),
  buildSeedLoan({
    loanNo: 'LN-001204',
    applicationId: 'APP-2026-0095',
    customerId: 'cust-1006',
    customerName: 'Ruwan Bandara',
    customerNo: 'CUST-10047',
    productCode: 'PL-01',
    productName: 'Personal Loan',
    interestMethod: 'REDUCING_BALANCE',
    annualRate: 15.5,
    principal: 1200000,
    tenureMonths: 24,
    disbursedDate: '2026-04-09',
    branch: 'Kurunegala',
    daysPastDue: 46,
    paidInstallments: 6,
    overduePenalties: { 7: 4800, 8: 2950 },
  }),
  buildSeedLoan({
    loanNo: 'LN-000401',
    applicationId: 'APP-2024-0042',
    customerId: 'cust-1004',
    customerName: 'Chamara Wijesinghe',
    customerNo: 'CUST-10038',
    productCode: 'ED-01',
    productName: 'Education Loan',
    interestMethod: 'FLAT_RATE',
    annualRate: 9.5,
    principal: 900000,
    tenureMonths: 12,
    disbursedDate: '2025-11-10',
    branch: 'Galle Branch',
    daysPastDue: 0,
    paidInstallments: 12,
  }),
];

export const PAYMENT_METHODS = [
  'Bank Transfer',
  'Standing Order',
  'Counter Cash',
  'Online Portal',
  'Cheque',
];

export const REPAYMENTS_SEED = [
  {
    receiptNo: 'RCP-88421',
    idempotencyKey: 'idem-88421-lk',
    loanNo: 'LN-001092',
    customerId: 'cust-1004',
    customerName: 'Chamara Wijesinghe',
    paymentDate: '2026-12-24',
    paymentMethod: 'Bank Transfer',
    referenceNo: 'SLIPS-904412',
    amount: 71842.0,
    allocatedPenalty: 0,
    allocatedInterest: 12184.0,
    allocatedPrincipal: 59658.0,
    unappliedSurplus: 0,
    allocations: [
      {
        installmentNo: 9,
        dueDate: '2026-12-12',
        allocatedPenalty: 0,
        allocatedInterest: 12184.0,
        allocatedPrincipal: 59658.0,
        totalAllocated: 71842.0,
        resultingStatus: 'PAID',
      },
    ],
    status: 'POSTED',
    recordedBy: {
      name: 'Sahan Bandara',
      email: 'sahan.b@loansphere.lk',
      role: 'Operations Cashier',
    },
    remarks: 'Monthly installment settled via SLIPS transfer.',
    reversalOf: null,
  },
  {
    receiptNo: 'RCP-88420',
    idempotencyKey: 'idem-88420-lk',
    loanNo: 'LN-000971',
    customerId: 'cust-1005',
    customerName: 'Sanduni Rathnayake',
    paymentDate: '2026-12-24',
    paymentMethod: 'Standing Order',
    referenceNo: 'SO-202612-0971',
    amount: 42000.0,
    allocatedPenalty: 0,
    allocatedInterest: 28000.0,
    allocatedPrincipal: 14000.0,
    unappliedSurplus: 0,
    allocations: [
      {
        installmentNo: 12,
        dueDate: '2027-01-01',
        allocatedPenalty: 0,
        allocatedInterest: 28000.0,
        allocatedPrincipal: 14000.0,
        totalAllocated: 42000.0,
        resultingStatus: 'PARTIAL',
      },
    ],
    status: 'POSTED',
    recordedBy: {
      name: 'Sahan Bandara',
      email: 'sahan.b@loansphere.lk',
      role: 'Operations Cashier',
    },
    remarks: 'Partial standing order sweep; balance due on installment #12.',
    reversalOf: null,
  },
  {
    receiptNo: 'RCP-88419',
    idempotencyKey: 'idem-88419-lk',
    loanNo: 'LN-000845',
    customerId: 'cust-1001',
    customerName: 'Nimal Fernando',
    paymentDate: '2026-12-05',
    paymentMethod: 'Standing Order',
    referenceNo: 'SO-202612-0845',
    amount: 144568.0,
    allocatedPenalty: 0,
    allocatedInterest: 34468.0,
    allocatedPrincipal: 110100.0,
    unappliedSurplus: 0,
    allocations: [
      {
        installmentNo: 14,
        dueDate: '2026-12-05',
        allocatedPenalty: 0,
        allocatedInterest: 34468.0,
        allocatedPrincipal: 110100.0,
        totalAllocated: 144568.0,
        resultingStatus: 'PAID',
      },
    ],
    status: 'POSTED',
    recordedBy: {
      name: 'Sahan Bandara',
      email: 'sahan.b@loansphere.lk',
      role: 'Operations Cashier',
    },
    remarks: 'Automated debit settled on due date.',
    reversalOf: null,
  },
  {
    receiptNo: 'RCP-88417',
    idempotencyKey: 'idem-88417-lk',
    loanNo: 'LN-000623',
    customerId: 'cust-1003',
    customerName: 'Apex Traders (SME)',
    paymentDate: '2026-12-20',
    paymentMethod: 'Cheque',
    referenceNo: 'CHQ-448902',
    amount: 32800.0,
    allocatedPenalty: 0,
    allocatedInterest: 32800.0,
    allocatedPrincipal: 0,
    unappliedSurplus: 0,
    allocations: [
      {
        installmentNo: 10,
        dueDate: '2026-11-28',
        allocatedPenalty: 0,
        allocatedInterest: 32800.0,
        allocatedPrincipal: 0,
        totalAllocated: 32800.0,
        resultingStatus: 'PARTIAL',
      },
    ],
    status: 'REVERSED',
    recordedBy: {
      name: 'Sahan Bandara',
      email: 'sahan.b@loansphere.lk',
      role: 'Operations Cashier',
    },
    remarks: 'Original cheque returned unpaid by clearing house.',
    reversalOf: null,
  },
  {
    receiptNo: 'REV-88417',
    idempotencyKey: 'idem-rev-88417-lk',
    loanNo: 'LN-000623',
    customerId: 'cust-1003',
    customerName: 'Apex Traders (SME)',
    paymentDate: '2026-12-21',
    paymentMethod: 'Cheque',
    referenceNo: 'CHQ-448902-RTN',
    amount: -32800.0,
    allocatedPenalty: 0,
    allocatedInterest: -32800.0,
    allocatedPrincipal: 0,
    unappliedSurplus: 0,
    allocations: [],
    status: 'REVERSAL',
    recordedBy: {
      name: 'Kasun Perera',
      email: 'kasun.perera@loansphere.lk',
      role: 'System Administrator',
    },
    remarks: 'Compensating reversal entry for dishonored cheque RCP-88417.',
    reversalOf: 'RCP-88417',
  },
];
