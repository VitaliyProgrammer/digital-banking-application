import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import { request, requestFile } from '@/shared/api/http';
import type { Page } from '@/shared/api/page';
import type { Currency } from '@/shared/lib/money';

export type ReceiptKind = 'BILLS' | 'TRANSFERS' | 'TOP_UPS' | 'EXCHANGE' | 'SAVINGS' | 'TAXES';

export type PaymentType =
  | 'TOP_UP'
  | 'TRANSFER'
  | 'CARD_TRANSFER'
  | 'BILL_PAYMENT'
  | 'EXCHANGE'
  | 'SAVINGS_DEPOSIT'
  | 'SAVINGS_WITHDRAWAL'
  | 'TAX_PAYMENT';

/** One receipt of the history: a payment, or several bills paid together. */
export interface Receipt {
  paymentId: string;
  type: PaymentType;
  currency: Currency;
  /** Without a sign, with the fee. */
  amount: number;
  description: string | null;
  /** What was paid, only for bills. */
  services: ProviderCategory[];
  completedAt: string;
}

export const receiptsApi = {
  /** Newest first; without a kind, all of them. */
  list: (kind: ReceiptKind | undefined, page: number, size: number) =>
    request<Page<Receipt>>(`/receipts?page=${page}&size=${size}${kind ? `&kind=${kind}` : ''}`),

  download: (paymentId: string) => requestFile(`/payments/${paymentId}/receipt`),

  sendByEmail: (paymentId: string) =>
    request<undefined>(`/payments/${paymentId}/receipt/email`, { method: 'POST' }),
};
