import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { LoginPage } from '../features/auth/LoginPage';
import { ProfileSettingsPage } from '../features/settings/ProfileSettingsPage';
import { CustomerManagementPage } from '../features/customers/CustomerManagementPage';
import { CustomerDetailsPage } from '../features/customers/CustomerDetailsPage';
import { LoanApplicationsPage } from '../features/applications/LoanApplicationsPage';
import { LoanApprovalsPage } from '../features/approvals/LoanApprovalsPage';
import { ActiveLoansPage } from '../features/loans/ActiveLoansPage';
import { RepaymentsPage } from '../features/repayments/RepaymentsPage';
import { FinancialAnalyticsPage } from '../features/analytics/FinancialAnalyticsPage';
import { ReportsPage } from '../features/reports/ReportsPage';
import { UserManagementPage } from '../features/users/UserManagementPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <AuthLayout />,
    children: [{ index: true, element: <LoginPage /> }],
  },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'customers', element: <CustomerManagementPage /> },
      { path: 'customers/:customerId', element: <CustomerDetailsPage /> },
      { path: 'applications', element: <LoanApplicationsPage /> },
      { path: 'approvals', element: <LoanApprovalsPage /> },
      { path: 'loans', element: <ActiveLoansPage /> },
      { path: 'repayments', element: <RepaymentsPage /> },
      { path: 'analytics', element: <FinancialAnalyticsPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'users', element: <UserManagementPage /> },
      { path: 'settings/profile', element: <ProfileSettingsPage /> },
    ],
  },
]);
