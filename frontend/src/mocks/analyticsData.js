export const ANALYTICS_BRANCHES = [
  'ALL',
  'Head Office',
  'Colombo Fort',
  'Kandy City',
  'Galle Branch',
  'Negombo',
  'Kurunegala',
];

export const PAR_AGING_BUCKETS = [
  { bucket: 'Current (0d)', amount: 249.2, accounts: 1034, color: '#0f2240' },
  { bucket: '1–30 DPD', amount: 21.6, accounts: 48, color: '#2b5b9e' },
  { bucket: '31–60 DPD', amount: 9.8, accounts: 24, color: '#d97706' },
  { bucket: '61–90 DPD', amount: 4.9, accounts: 11, color: '#ea580c' },
  { bucket: '90+ DPD (NPL)', amount: 2.58, accounts: 7, color: '#b91c1c' },
];

export const PRODUCT_MIX = [
  { name: 'Housing Loan', value: 162.4, color: '#0f2240' },
  { name: 'SME Working Capital', value: 124.8, color: '#1e4378' },
  { name: 'Auto Finance', value: 98.2, color: '#2b5b9e' },
  { name: 'Personal Loan', value: 74.6, color: '#60a5fa' },
  { name: 'Education Loan', value: 26.5, color: '#93b4e1' },
];

export const BRANCH_PERFORMANCE = [
  { branch: 'Head Office', disbursed: 128.4, outstanding: 76.2, nplPct: 1.2 },
  { branch: 'Colombo Fort', disbursed: 114.2, outstanding: 71.5, nplPct: 2.4 },
  { branch: 'Kandy City', disbursed: 76.8, outstanding: 46.1, nplPct: 1.9 },
  { branch: 'Galle Branch', disbursed: 64.5, outstanding: 37.8, nplPct: 1.4 },
  { branch: 'Negombo', disbursed: 56.2, outstanding: 31.4, nplPct: 2.1 },
  { branch: 'Kurunegala', disbursed: 46.4, outstanding: 25.1, nplPct: 2.8 },
];

export const YIELD_CASHFLOW_SERIES = {
  '6m': [
    { month: 'Jul', interest: 3.12, fees: 0.42 },
    { month: 'Aug', interest: 3.38, fees: 0.48 },
    { month: 'Sep', interest: 3.55, fees: 0.45 },
    { month: 'Oct', interest: 3.84, fees: 0.56 },
    { month: 'Nov', interest: 4.11, fees: 0.61 },
    { month: 'Dec', interest: 4.39, fees: 0.68 },
  ],
  '12m': [
    { month: 'Jan', interest: 2.48, fees: 0.31 },
    { month: 'Feb', interest: 2.55, fees: 0.34 },
    { month: 'Mar', interest: 2.74, fees: 0.38 },
    { month: 'Apr', interest: 2.69, fees: 0.36 },
    { month: 'May', interest: 2.91, fees: 0.41 },
    { month: 'Jun', interest: 3.04, fees: 0.40 },
    { month: 'Jul', interest: 3.12, fees: 0.42 },
    { month: 'Aug', interest: 3.38, fees: 0.48 },
    { month: 'Sep', interest: 3.55, fees: 0.45 },
    { month: 'Oct', interest: 3.84, fees: 0.56 },
    { month: 'Nov', interest: 4.11, fees: 0.61 },
    { month: 'Dec', interest: 4.39, fees: 0.68 },
  ],
  ytd: [
    { month: 'Q1', interest: 7.77, fees: 1.03 },
    { month: 'Q2', interest: 8.64, fees: 1.17 },
    { month: 'Q3', interest: 10.05, fees: 1.35 },
    { month: 'Q4', interest: 12.34, fees: 1.85 },
  ],
};

export const ORIGINATION_FUNNEL = [
  { stage: 'Submitted Applications', count: 420, conversion: 100, color: 'bg-navy-900' },
  { stage: 'KYC Verified', count: 368, conversion: 87.6, color: 'bg-navy-800' },
  { stage: 'Underwriting Review', count: 325, conversion: 77.4, color: 'bg-navy-700' },
  { stage: 'Credit Approved', count: 274, conversion: 65.2, color: 'bg-navy-600' },
  { stage: 'Disbursed & Active', count: 256, conversion: 61.0, color: 'bg-status-success' },
];

export const REPORT_CATALOG = [
  {
    id: 'portfolio-summary',
    title: 'Portfolio Summary Report',
    category: 'Portfolio',
    description: 'Active loans, disbursed principal, outstanding balance, weighted rate, and DPD snapshot.',
    formats: ['CSV', 'PDF Preview'],
  },
  {
    id: 'par-aging',
    title: 'Arrears & PAR Aging Report',
    category: 'Risk',
    description: 'Exposure breakdown across Current, 1–30, 31–60, 61–90, and 90+ DPD (NPL) buckets.',
    formats: ['CSV', 'PDF Preview'],
  },
  {
    id: 'daily-collections',
    title: 'Daily Collection Ledger',
    category: 'Collections',
    description: 'All posted receipts and compensating reversal entries with waterfall P/I/Fee splits.',
    formats: ['CSV', 'PDF Preview'],
  },
  {
    id: 'customer-kyc',
    title: 'Customer & KYC Compliance Register',
    category: 'Compliance',
    description: 'Masked borrower register with credit scores, DTI metrics, and KYC verification status.',
    formats: ['CSV'],
  },
  {
    id: 'approval-audit',
    title: 'Maker-Checker Approval Audit',
    category: 'Audit',
    description: 'Origination applications, maker identity, risk bands, and underwriting decision history.',
    formats: ['CSV'],
  },
  {
    id: 'powerbi-export',
    title: 'Power BI Fact Table Export',
    category: 'BI & Analytics',
    description: 'Star-schema compatible CSV dataset mirroring vw_fact_loans for Power BI Desktop.',
    formats: ['CSV'],
  },
];

export const INITIAL_EXPORTS = [
  {
    id: 'EXP-2026-091',
    reportTitle: 'Arrears & PAR Aging Report',
    branch: 'All Branches',
    format: 'CSV',
    generatedBy: 'Kasun Perera',
    generatedAt: '2026-12-26 08:10 AM',
    rows: 1124,
  },
  {
    id: 'EXP-2026-090',
    reportTitle: 'Daily Collection Ledger',
    branch: 'Head Office',
    format: 'CSV',
    generatedBy: 'Sahan Bandara',
    generatedAt: '2026-12-24 05:30 PM',
    rows: 46,
  },
  {
    id: 'EXP-2026-089',
    reportTitle: 'Maker-Checker Approval Audit',
    branch: 'All Branches',
    format: 'PDF Preview',
    generatedBy: 'Dilshan Fernando',
    generatedAt: '2026-12-23 04:15 PM',
    rows: 84,
  },
];
