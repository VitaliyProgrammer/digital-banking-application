import type { Payment } from '@/features/payments/api/paymentsApi';
import { ApiError } from '@/shared/api/ApiError';
import { request } from '@/shared/api/http';

export type TaxGroup = 'GROUP_1' | 'GROUP_2' | 'GROUP_3';

export interface OpenBusinessRequest {
  /** As registered: "ФОП Іваненко Олена". */
  name: string;
  taxId: string;
  /** "62.01", the main one first. */
  kvedCodes: string[];
  taxGroup: TaxGroup;
  vatPayer: boolean;
  /** "2024-03-15" */
  registeredOn: string;
}

export interface Business extends OpenBusinessRequest {
  id: string;
  businessAccountId: string;
  businessAccountNumber: string;
  businessBalance: number;
  /** Whether the bank pays the tax on its due date by itself. */
  autoPayTax: boolean;
  /** What is in the tax jar right now. */
  taxReserve: number;
  /** Group 3: the share of every income put into the tax jar; zero for groups 1 and 2. */
  taxRatePercent: number;
  /** Groups 1 and 2: the fixed tax a month; zero for group 3. */
  monthlyTax: number;
  /** "2026-Q4" */
  quarter: string;
  quarterIncome: number;
  quarterTax: number;
}

export interface BusinessIncome {
  paymentId: string;
  amount: number;
  /** Put into the tax jar at the same moment. */
  tax: number;
  createdAt: string;
}

/** ACCRUING: a group 3 quarter still going on, its tax still grows. */
export type TaxPeriodStatus = 'ACCRUING' | 'OPEN' | 'OVERDUE' | 'PAID' | 'NOTHING_DUE';

export interface TaxPeriod {
  /** "2026-11" for groups 1 and 2, "2026-Q4" for group 3. */
  period: string;
  dueDate: string;
  amount: number;
  paid: number;
  left: number;
  status: TaxPeriodStatus;
}

export const businessApi = {
  /** The client's sole proprietor's account, or null when there is none yet. */
  find: async (): Promise<Business | null> => {
    try {
      return await request<Business>('/business');
    } catch (error) {
      if (error instanceof ApiError && error.code === 'business-not-found') {
        return null;
      }
      throw error;
    }
  },

  /** Opens the business account, the tax jar and the card, all together. */
  open: (business: OpenBusinessRequest) => request<Business>('/business', { method: 'POST', body: business }),

  setAutoPay: (enabled: boolean) =>
    request<Business>('/business/tax-auto-pay', { method: 'PUT', body: { enabled } }),

  /** The last 20, newest first. */
  incomes: () => request<BusinessIncome[]>('/business/incomes'),

  /** Newest first. */
  taxPeriods: () => request<TaxPeriod[]>('/tax/periods'),

  /** All that is left for the period; the bank itself makes sure that it is never paid twice. */
  payTax: (period: string) => request<Payment>(`/tax/periods/${period}/payments`, { method: 'POST' }),
};
