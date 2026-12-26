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
import { PlaceholderPage } from '../pages/PlaceholderPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <AuthLayout />,
    children: [
      {
        index: true,
        element: <LoginPage />,
      },
    ],
  },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: 'customers',
        element: <CustomerManagementPage />,
      },
      {
        path: 'customers/:customerId',
        element: <CustomerDetailsPage />,
      },
      {
        path: 'applications',
        element: <LoanApplicationsPage />,
      },
      {
        path: 'approvals',
        element: <LoanApprovalsPage />,
      },
      {
        path: 'loans',
        element: <ActiveLoansPage />,
      },
      {
        path: 'repayments',
        element: <RepaymentsPage />,
      },
      {
        path: 'analytics',
        element: (
          <PlaceholderPage
            title="Financial Analytics"
            description="Deep PAR aging, vintage trends, yield analysis, and Power BI integration."
            phase="Step 6"
          />
        ),
      },
      {
        path: 'reports',
        element: (
          <PlaceholderPage
            title="Reports"
            description="Downloadable PDF/CSV portfolio statements, arrears, and audit reports."
            phase="Step 6"
          />
        ),
      },
      {
        path: 'users',
        element: (
          <PlaceholderPage
            title="User Management"
            description="Staff accounts, role-based access control, and branch assignments."
            phase="Step 6"
          />
        ),
      },
      {
        path: 'settings/profile',
        element: <ProfileSettingsPage />,
      },
    ],
  },
]);
