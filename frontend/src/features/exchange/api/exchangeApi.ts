import { request } from '@/shared/api/http';
import type { Currency } from '@/shared/lib/money';

export interface ExchangeQuoteRequest {
  fromAccountId: string;
  toAccountId: string;
  /** How much to sell, in the currency of the source account. */
  amount: number;
}

/** The bank's price: exactly what leaves one account and arrives on the other, if accepted in time. */
export interface ExchangeQuote {
  id: string;
  fromCurrency: Currency;
  toCurrency: Currency;
  sellAmount: number;
  buyAmount: number;
  /** Units of the bought currency for one unit of the sold one. */
  rate: number;
  expiresAt: string;
}

export const exchangeApi = {
  /** Only a price: no money moves until the quote is accepted (paymentsApi.exchange). */
  quote: (quoteRequest: ExchangeQuoteRequest) =>
    request<ExchangeQuote>('/exchange/quotes', { method: 'POST', body: quoteRequest }),
};
