export const CURRENT_USER = {
  name: 'Kasun Perera',
  role: 'System Administrator',
  email: 'kasun.perera@loansphere.lk',
  branch: 'Head Office',
  currency: 'LKR',
};

export const DASHBOARD_KPIS = {
  totalCustomers: {
    value: 2486,
    trend: '+8.4%',
    trendDirection: 'up',
    caption: 'vs last month',
  },
  activeLoans: {
    value: 1124,
    currentPercent: 96.2,
    delinquentCount: 42,
  },
  totalLoanAmount: {
    value: 486500000,
    trend: '+12.1%',
    trendDirection: 'up',
    caption: 'cumulative disbursed',
  },
  pendingApplications: {
    value: 14,
    highPriorityCount: 5,
  },
  totalRepayments: {
    value: 198420000,
    efficiencyPercent: 94.8,
    monthlyTarget: 18000000,
    monthlyCollected: 17064000,
  },
  outstandingBalance: {
    value: 288080000,
    principal: 249200000,
    interest: 38880000,
    par30Percent: 3.8,
  },
};

export const MONTHLY_LOAN_TRENDS = {
  '6m': [
    { month: 'Jul', disbursed: 34.2, repayments: 22.4 },
    { month: 'Aug', disbursed: 41.5, repayments: 25.1 },
    { month: 'Sep', disbursed: 38.0, repayments: 28.6 },
    { month: 'Oct', disbursed: 46.8, repayments: 30.2 },
    { month: 'Nov', disbursed: 52.1, repayments: 34.0 },
    { month: 'Dec', disbursed: 58.4, repayments: 37.3 },
  ],
  '12m': [
    { month: 'Jan', disbursed: 28.4, repayments: 19.2 },
    { month: 'Feb', disbursed: 31.0, repayments: 20.5 },
    { month: 'Mar', disbursed: 35.6, repayments: 22.1 },
    { month: 'Apr', disbursed: 30.2, repayments: 23.4 },
    { month: 'May', disbursed: 39.1, repayments: 25.0 },
    { month: 'Jun', disbursed: 36.4, repayments: 26.2 },
    { month: 'Jul', disbursed: 34.2, repayments: 22.4 },
    { month: 'Aug', disbursed: 41.5, repayments: 25.1 },
    { month: 'Sep', disbursed: 38.0, repayments: 28.6 },
    { month: 'Oct', disbursed: 46.8, repayments: 30.2 },
    { month: 'Nov', disbursed: 52.1, repayments: 34.0 },
    { month: 'Dec', disbursed: 58.4, repayments: 37.3 },
  ],
};

export const LOAN_STATUS_DISTRIBUTION = [
  { name: 'Active', key: 'ACTIVE', value: 1124, color: '#0f2240' },
  { name: 'Closed', key: 'CLOSED', value: 427, color: '#2b5b9e' },
  { name: 'Pending Approval', key: 'PENDING', value: 194, color: '#d97706' },
  { name: 'Delinquent', key: 'DELINQUENT', value: 116, color: '#b91c1c' },
  { name: 'Rejected / Draft', key: 'DRAFT', value: 79, color: '#94a3b8' },
];

export const PENDING_APPROVALS = [
  {
    id: 'APP-2026-0412',
    customerName: 'Nimal Fernando',
    product: 'Personal Loan',
    amount: 2500000,
    tenureMonths: 48,
    dtiRatio: 31.4,
    riskBand: 'LOW',
    submittedDate: '2026-12-23',
    status: 'UNDER_REVIEW',
  },
  {
    id: 'APP-2026-0411',
    customerName: 'Dilini Silva',
    product: 'Auto Finance',
    amount: 4800000,
    tenureMonths: 60,
    dtiRatio: 39.2,
    riskBand: 'MEDIUM',
    submittedDate: '2026-12-23',
    status: 'PENDING',
  },
  {
    id: 'APP-2026-0409',
    customerName: 'Apex Traders (SME)',
    product: 'SME Working Capital',
    amount: 12000000,
    tenureMonths: 36,
    dtiRatio: 46.8,
    riskBand: 'HIGH',
    submittedDate: '2026-12-22',
    status: 'UNDER_REVIEW',
  },
  {
    id: 'APP-2026-0406',
    customerName: 'Chamara Wijesinghe',
    product: 'Housing Loan',
    amount: 18500000,
    tenureMonths: 180,
    dtiRatio: 34.5,
    riskBand: 'LOW',
    submittedDate: '2026-12-21',
    status: 'PENDING',
  },
  {
    id: 'APP-2026-0402',
    customerName: 'Malsha Gunasekara',
    product: 'Education Loan',
    amount: 1650000,
    tenureMonths: 36,
    dtiRatio: 28.0,
    riskBand: 'LOW',
    submittedDate: '2026-12-20',
    status: 'PENDING',
  },
];

export const RECENT_REPAYMENTS = [
  {
    receiptNo: 'RCP-88421',
    loanNo: 'LN-001092',
    customerName: 'Tharindu Jayawardena',
    method: 'Bank Transfer',
    time: '10:42 AM',
    amount: 68500,
    status: 'POSTED',
  },
  {
    receiptNo: 'RCP-88420',
    loanNo: 'LN-000845',
    customerName: 'Sanduni Rathnayake',
    method: 'Standing Order',
    time: '09:58 AM',
    amount: 112000,
    status: 'POSTED',
  },
  {
    receiptNo: 'RCP-88419',
    loanNo: 'LN-001204',
    customerName: 'Ruwan Bandara',
    method: 'Counter Cash',
    time: '09:15 AM',
    amount: 45250,
    status: 'POSTED',
  },
  {
    receiptNo: 'RCP-88418',
    loanNo: 'LN-000971',
    customerName: 'Amaya Wickramasinghe',
    method: 'Online Portal',
    time: 'Yesterday',
    amount: 94000,
    status: 'POSTED',
  },
  {
    receiptNo: 'RCP-88417',
    loanNo: 'LN-000623',
    customerName: 'Harsha Senanayake',
    method: 'Bank Transfer',
    time: 'Yesterday',
    amount: 32800,
    status: 'REVERSED',
  },
];

export const RECENT_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'High-value loan awaiting approval',
    description: 'APP-2026-0409 (LKR 12.0M) requires Credit Manager review.',
    time: '12 min ago',
    tone: 'warning',
  },
  {
    id: 'n2',
    title: 'Daily EOD batch completed',
    description: 'DPD aging updated for 1,124 active loans; 3 new alerts raised.',
    time: '2 hrs ago',
    tone: 'success',
  },
  {
    id: 'n3',
    title: 'Payment reversal recorded',
    description: 'RCP-88417 reversed with audit reference AUD-9921.',
    time: 'Yesterday',
    tone: 'danger',
  },
];
