import { request } from '@/shared/api/http';
import type { Currency } from '@/shared/lib/money';

export type SpendingCategory = 'TRANSFERS' | 'SAVINGS' | 'UTILITIES' | 'MOBILE' | 'INTERNET';

export interface Spending {
  from: string;
  to: string;
  currency: Currency;
  total: number;
  /** Largest first; a category with nothing spent is left out. */
  categories: { category: SpendingCategory; amount: number }[];
}

export const spendingApi = {
  /** Both days included, "2026-11-01". With a card: only what was paid with that card. */
  get: (from: string, to: string, cardId?: string) =>
    request<Spending>(`/payments/spending?${new URLSearchParams({ from, to, ...(cardId && { cardId }) })}`),
};
