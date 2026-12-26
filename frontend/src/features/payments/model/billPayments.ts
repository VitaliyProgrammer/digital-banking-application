import { keepPreviousData, skipToken, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { sumMoney } from '@/shared/lib/money';
import {
  paymentsApi,
  type BillBatchRequest,
  type FeeQuote,
  type Payment,
  type PaymentStatus,
} from '../api/paymentsApi';
import { refreshAfterPayment, usePaymentMutation } from './usePaymentMutation';

/** The provider usually answers in a couple of seconds; an unclear answer is checked by the bank less often. */
const POLL_MS: Partial<Record<PaymentStatus, number>> = { PENDING: 1500, PROCESSING: 1500, UNKNOWN: 5000 };

export function useProviders() {
  return useQuery({
    queryKey: ['providers'],
    queryFn: paymentsApi.providers,
    staleTime: Infinity,
  });
}

/** The companies typed before. Without them the form works the same, so an error is not shown. */
export function usePaidCompanies() {
  return useQuery({
    queryKey: ['paid-companies'],
    queryFn: paymentsApi.paidCompanies,
  });
}

/** The address and the personal account typed the last time, to start from. */
export function useLastPaidHome() {
  return useQuery({
    queryKey: ['last-home'],
    queryFn: paymentsApi.lastPaidHome,
    // The form waits for the answer. Without it the client types the address, which is better than a long wait.
    retry: false,
  });
}

export function usePayBill() {
  return usePaymentMutation(paymentsApi.payBill);
}

export function usePayBills() {
  return usePaymentMutation(paymentsApi.payBills);
}

export type Bill = Pick<BillBatchRequest['bills'][number], 'providerId' | 'amount'>;

/** The fees of several bills added up; an empty list means there is nothing to price yet. */
export function useBillsFeeQuote(bills: Bill[]) {
  return useQuery({
    queryKey: ['fee', 'bills', bills],
    queryFn:
      bills.length === 0
        ? skipToken
        : async (): Promise<FeeQuote> => {
            const quotes = await Promise.all(
              bills.map(({ providerId, amount }) => paymentsApi.billFee(providerId, amount)),
            );
            const sum = (part: 'amount' | 'fee' | 'total') => sumMoney(quotes.map((quote) => quote[part]));
            return {
              currency: quotes[0]?.currency ?? 'UAH',
              amount: sum('amount'),
              fee: sum('fee'),
              total: sum('total'),
            };
          },
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

/**
 * Follows accepted bills until their providers answer. The money is held at once, so a refusal brings it back:
 * balances are refreshed again with every result, together with the cashback it earned.
 */
export function useBillPaymentResults(accepted: Payment[]): Payment[] {
  const queryClient = useQueryClient();
  const payments = useQueries({
    queries: accepted.map((payment) => ({
      queryKey: ['payments', payment.id],
      queryFn: () => paymentsApi.payment(payment.id),
      initialData: payment,
      refetchInterval: ({ state }: { state: { data: Payment | undefined } }) =>
        POLL_MS[state.data?.status ?? 'PROCESSING'] ?? false,
    })),
  }).map((query) => query.data);
  const settled = payments.filter(({ status }) => status === 'COMPLETED' || status === 'FAILED').length;

  useEffect(() => {
    if (settled > 0) {
      void refreshAfterPayment(queryClient);
    }
  }, [settled, queryClient]);

  return payments;
}
