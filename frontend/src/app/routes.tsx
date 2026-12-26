import type { ReactNode } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { AccountsPage } from '@/features/accounts/pages/AccountsPage';
import { CardsPage } from '@/features/cards/pages/CardsPage';
import { ConfirmEmailPage } from '@/features/auth/pages/ConfirmEmailPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { GuestOnly } from '@/features/auth/routes/GuestOnly';
import { RequireAuth } from '@/features/auth/routes/RequireAuth';
import { RequireRole } from '@/features/auth/routes/RequireRole';
import { BusinessPage } from '@/features/business/pages/BusinessPage';
import { CashbackPage } from '@/features/cashback/pages/CashbackPage';
import { CreditLinePage } from '@/features/credit/pages/CreditLinePage';
import { ExchangePage } from '@/features/exchange/pages/ExchangePage';
import { HomePage } from '@/features/home/pages/HomePage';
import { PaymentsPage } from '@/features/payments/pages/PaymentsPage';
import { TransfersPage } from '@/features/payments/pages/TransfersPage';
import { ReceiptsPage } from '@/features/receipts/pages/ReceiptsPage';
import { SavingsPage } from '@/features/savings/pages/SavingsPage';
import { StaffSupportPage } from '@/features/support/pages/StaffSupportPage';
import { SupportPage } from '@/features/support/pages/SupportPage';
import { AppLayout } from './layout/AppLayout';
import { NAVIGATION, STAFF_NAVIGATION, type NavigationItem } from './layout/navigation';
import type { RouteHandle } from './layout/PageHeading';

/** The screen of every section of both menus. */
const SCREENS: Partial<Record<string, ReactNode>> = {
  '/': <HomePage />,
  '/accounts': <AccountsPage />,
  '/cards': <CardsPage />,
  '/transfers': <TransfersPage />,
  '/payments': <PaymentsPage />,
  '/receipts': <ReceiptsPage />,
  '/exchange': <ExchangePage />,
  '/savings': <SavingsPage />,
  '/cashback': <CashbackPage />,
  '/credit-line': <CreditLinePage />,
  '/business': <BusinessPage />,
  '/support': <SupportPage />,
  '/staff/support': <StaffSupportPage />,
};

const toRoute = (item: NavigationItem): RouteObject => {
  const handle: RouteHandle = item.path === '/' ? {} : { title: item.label };
  return { path: item.path, element: SCREENS[item.path], handle };
};

export const routes: RouteObject[] = [
  {
    element: <GuestOnly />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  // These two open from an email, so they work whether the client is logged in or not.
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/confirm-email', element: <ConfirmEmailPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            element: <RequireRole roles={['CLIENT']} otherwise="/staff/support" />,
            children: NAVIGATION.map(toRoute),
          },
          {
            element: <RequireRole roles={['SUPPORT', 'ADMIN']} otherwise="/" />,
            children: STAFF_NAVIGATION.map(toRoute),
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
];
