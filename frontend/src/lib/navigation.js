import {
  LayoutDashboard,
  BarChart3,
  Users,
  FileText,
  CheckCircle2,
  CreditCard,
  Banknote,
  FileBarChart2,
  ShieldCheck,
  Settings,
} from 'lucide-react';

export const NAVIGATION_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        label: 'Dashboard',
        to: '/',
        icon: LayoutDashboard,
        end: true,
      },
      {
        label: 'Financial Analytics',
        to: '/analytics',
        icon: BarChart3,
      },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    items: [
      {
        label: 'Customers',
        to: '/customers',
        icon: Users,
      },
    ],
  },
  {
    id: 'lending',
    label: 'Lending Operations',
    items: [
      {
        label: 'Loan Applications',
        to: '/applications',
        icon: FileText,
      },
      {
        label: 'Loan Approvals',
        to: '/approvals',
        icon: CheckCircle2,
        badge: '14',
        badgeTone: 'warning',
      },
      {
        label: 'Active Loans',
        to: '/loans',
        icon: CreditCard,
      },
      {
        label: 'Repayments',
        to: '/repayments',
        icon: Banknote,
      },
    ],
  },
  {
    id: 'admin',
    label: 'Reporting & Admin',
    items: [
      {
        label: 'Reports',
        to: '/reports',
        icon: FileBarChart2,
      },
      {
        label: 'User Management',
        to: '/users',
        icon: ShieldCheck,
      },
      {
        label: 'Profile Settings',
        to: '/settings/profile',
        icon: Settings,
      },
    ],
  },
];

export const ROUTE_TITLES = {
  '/': 'Admin Dashboard',
  '/analytics': 'Financial Analytics',
  '/customers': 'Customer Management',
  '/applications': 'Loan Applications',
  '/approvals': 'Loan Approval Management',
  '/loans': 'Active Loans',
  '/repayments': 'Repayment Management',
  '/reports': 'Reports',
  '/users': 'User Management',
  '/settings/profile': 'Profile Settings',
};
