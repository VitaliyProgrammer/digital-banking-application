import { request } from '@/shared/api/http';
import type { Page } from '@/shared/api/page';
import type { Currency } from '@/shared/lib/money';

export type AccountType = 'CLIENT' | 'SAVINGS' | 'BUSINESS' | 'TAX_RESERVE';

export interface Account {
  id: string;
  number: string;
  currency: Currency;
  type: AccountType;
  status: 'ACTIVE' | 'FROZEN' | 'CLOSED';
  balance: number;
  creditLimit: number | null;
  createdAt: string;
}

export type TransactionType =
  | 'DEPOSIT'
  | 'TRANSFER'
  | 'CARD_TRANSFER'
  | 'HOLD'
  | 'CAPTURE'
  | 'RELEASE'
  | 'EXCHANGE'
  | 'INTEREST'
  | 'CASHBACK'
  | 'CREDIT_CHARGES';

export interface StatementEntry {
  transactionId: string;
  type: TransactionType;
  direction: 'DEBIT' | 'CREDIT';
  amount: number;
  balanceAfter: number;
  description: string | null;
  createdAt: string;
}

export const accountsApi = {
  list: () => request<Account[]>('/accounts'),

  /** Only the first account in a currency: further ones come with cards. */
  open: (currency: Currency) => request<Account>('/accounts', { method: 'POST', body: { currency } }),

  /** Newest first, page 0 is the latest operations. */
  statement: (accountId: string, page: number, size: number) =>
    request<Page<StatementEntry>>(`/accounts/${accountId}/transactions?page=${page}&size=${size}`),
};
