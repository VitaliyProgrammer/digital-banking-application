import type { uk } from '@/shared/i18n/locales/uk';

/** A key of the nav texts: 'home', 'cards', … */
export type NavKey = keyof typeof uk.nav;

export interface NavigationItem {
  path: string;
  label: NavKey;
}

/** The sidebar of the approved mockup, in its order. */
export const NAVIGATION: NavigationItem[] = [
  { path: '/', label: 'home' },
  { path: '/accounts', label: 'accounts' },
  { path: '/cards', label: 'cards' },
  { path: '/transfers', label: 'transfers' },
  { path: '/payments', label: 'payments' },
  { path: '/receipts', label: 'receipts' },
  { path: '/exchange', label: 'exchange' },
  { path: '/savings', label: 'savings' },
  { path: '/cashback', label: 'cashback' },
  { path: '/credit-line', label: 'creditLine' },
  { path: '/business', label: 'business' },
  { path: '/support', label: 'support' },
];

/** The menu of an employee: a work account has no cards or money of its own. */
export const STAFF_NAVIGATION: NavigationItem[] = [{ path: '/staff/support', label: 'staffSupport' }];
