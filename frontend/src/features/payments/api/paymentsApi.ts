import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import { request } from '@/shared/api/http';
import type { Currency } from '@/shared/lib/money';

export type PaymentStatus = 'PENDING' | 'PROCESSING' | 'UNKNOWN' | 'COMPLETED' | 'FAILED';

/** The part of the bank's payment the screens use. */
export interface Payment {
  id: string;
  status: PaymentStatus;
  currency: Currency;
  amount: number;
  fee: number;
  description: string | null;
  /** Why the provider refused, in its own words. */
  failureReason?: string | null;
  createdAt: string;
}

export interface TopUpRequest {
  accountId: string;
  amount: number;
}

export interface TransferRequest {
  fromAccountId: string;
  /** The recipient's IBAN; the bank accepts it with spaces, the way people copy it. */
  toAccountNumber: string;
  amount: number;
  description?: string;
}

export interface CardTransferRequest {
  fromCardId: string;
  toCardNumber: string;
  amount: number;
  description?: string;
}

/** A company the bank pays on the client's behalf. */
export interface Provider {
  id: string;
  code: string;
  name: string;
  category: ProviderCategory;
  /** Only a card in the same currency can pay it. */
  currency: Currency;
  /** Any company missing from the list: the client types its name. */
  namedByClient: boolean;
}

/** A company the client typed in an earlier bill. */
export interface PaidCompany {
  category: ProviderCategory;
  currency: Currency;
  /** Only for OTHER. */
  serviceName: string | null;
  companyName: string;
}

/** The home of the last bill; nothing is there before the first one. */
export interface PaidHome {
  city: string | null;
  address: string | null;
  apartment: string | null;
  accountNumber: string | null;
}

export interface BillPaymentRequest {
  providerId: string;
  /** The personal account at the provider, or a phone number for a mobile operator. */
  accountNumber: string;
  fromCardId: string;
  amount: number;
}

/** Several bills of one home: the payer and the address are given once. */
export interface BillBatchRequest {
  firstName: string;
  lastName: string;
  city: string;
  address: string;
  /** Empty for a private house. */
  apartment: string;
  fromCardId: string;
  /** The number is the personal account at the provider, or a phone number for a mobile operator. */
  bills: {
    providerId: string;
    accountNumber: string;
    amount: number;
    /** What is paid, only for the OTHER category. */
    serviceName?: string;
    /** Who is paid, only for a provider named by the client. */
    companyName?: string;
  }[];
}

/** Into a jar or out of it; the names are the bank's paths. */
export type SavingsDirection = 'deposits' | 'withdrawals';

export interface SavingsTransferRequest {
  savingsId: string;
  direction: SavingsDirection;
  /** The client's account in the currency of the jar. */
  accountId: string;
  amount: number;
}

/** What a payment will cost, priced by the same tariff the payment itself is charged by. */
export interface FeeQuote {
  currency: Currency;
  amount: number;
  fee: number;
  /** Amount and fee: what leaves the sender's account. */
  total: number;
}

/** The key makes a repeated request return the first payment instead of paying twice. */
const withKey = (idempotencyKey: string) => ({ 'Idempotency-Key': idempotencyKey });

export const paymentsApi = {
  topUp: (topUp: TopUpRequest, idempotencyKey: string) =>
    request<Payment>('/payments/top-up', { method: 'POST', body: topUp, headers: withKey(idempotencyKey) }),

  transfer: (transfer: TransferRequest, idempotencyKey: string) =>
    request<Payment>('/payments/transfers', {
      method: 'POST',
      body: transfer,
      headers: withKey(idempotencyKey),
    }),

  cardTransfer: (transfer: CardTransferRequest, idempotencyKey: string) =>
    request<Payment>('/payments/card-transfers', {
      method: 'POST',
      body: transfer,
      headers: withKey(idempotencyKey),
    }),

  transferFee: (fromAccountId: string, amount: number) =>
    request<FeeQuote>(
      `/payments/transfers/fee?${new URLSearchParams({ fromAccountId, amount: String(amount) })}`,
    ),

  providers: () => request<Provider[]>('/bill-payments/providers'),

  /** Accepts a price given by exchangeApi.quote: the amounts are the ones in the quote. */
  exchange: (quoteId: string, idempotencyKey: string) =>
    request<Payment>('/exchange', { method: 'POST', body: { quoteId }, headers: withKey(idempotencyKey) }),

  savingsTransfer: (
    { savingsId, direction, accountId, amount }: SavingsTransferRequest,
    idempotencyKey: string,
  ) =>
    request<Payment>(`/savings/${savingsId}/${direction}`, {
      method: 'POST',
      body: { accountId, amount },
      headers: withKey(idempotencyKey),
    }),

  /** The bank answers at once with PROCESSING; the result is asked for with `payment`. */
  payBill: (bill: BillPaymentRequest, idempotencyKey: string) =>
    request<Payment>('/bill-payments', { method: 'POST', body: bill, headers: withKey(idempotencyKey) }),

  /** The money of every bill is held together, or none is paid. The payments come in the order of the bills,
   * still PROCESSING; the results are asked for with `payment`. */
  /** The last one paid first. */
  paidCompanies: () => request<PaidCompany[]>('/bill-payments/companies'),

  lastPaidHome: () => request<PaidHome>('/bill-payments/last-home'),

  payBills: (batch: BillBatchRequest, idempotencyKey: string) =>
    request<Payment[]>('/bill-payments/batch', {
      method: 'POST',
      body: batch,
      headers: withKey(idempotencyKey),
    }),

  billFee: (providerId: string, amount: number) =>
    request<FeeQuote>(`/bill-payments/fee?${new URLSearchParams({ providerId, amount: String(amount) })}`),

  payment: (paymentId: string) => request<Payment>(`/payments/${paymentId}`),

  cardTransferFee: (fromCardId: string, amount: number) =>
    request<FeeQuote>(
      `/payments/card-transfers/fee?${new URLSearchParams({ fromCardId, amount: String(amount) })}`,
    ),
};
