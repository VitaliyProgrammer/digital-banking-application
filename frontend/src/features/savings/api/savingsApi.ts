import { request } from '@/shared/api/http';
import type { Currency } from '@/shared/lib/money';

export interface SavingsJar {
  id: string;
  number: string;
  currency: Currency;
  balance: number;
  /** Percent a year: 12.00 */
  annualRate: number;
  /** Earned this month, paid out on the 1st of the next one. */
  accruedInterest: number;
  createdAt: string;
}

export const savingsApi = {
  list: () => request<SavingsJar[]>('/savings'),

  /** Percent a year by currency, known before a jar is opened: { UAH: 12.00, USD: 2.00 } */
  rates: () => request<Partial<Record<Currency, number>>>('/savings/rates'),

  /** One jar per currency: the bank refuses a second one. */
  open: (currency: Currency) => request<SavingsJar>('/savings', { method: 'POST', body: { currency } }),
};
