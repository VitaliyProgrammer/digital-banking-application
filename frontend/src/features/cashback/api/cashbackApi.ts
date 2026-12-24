import { request } from '@/shared/api/http';

export type ProviderCategory =
  'ELECTRICITY' | 'WATER' | 'GAS' | 'HEATING' | 'INTERNET' | 'TV' | 'WASTE' | 'METERS' | 'OTHER' | 'MOBILE';

/** Cashback for one paid bill. */
export interface CashbackItem {
  paymentId: string;
  category: ProviderCategory;
  paymentAmount: number;
  /** The percent on the day of the payment: it may differ from today's. */
  rate: number;
  amount: number;
  earnedAt: string;
}

export interface Cashback {
  /** "2026-11" */
  period: string;
  earned: number;
  monthlyCap: number;
  remaining: number;
  paidOut: boolean;
  /** Percent of a bill by its category: { MOBILE: 5.00, INTERNET: 3.00, … } */
  rates: Partial<Record<ProviderCategory, number>>;
  /** Oldest first. */
  items: CashbackItem[];
}

export const cashbackApi = {
  currentMonth: () => request<Cashback>('/cashback'),

  /** Any month, "2026-11". */
  month: (period: string) => request<Cashback>(`/cashback?period=${period}`),
};
