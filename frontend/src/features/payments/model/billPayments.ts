import { keepPreviousData, skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { paymentsApi, type Payment, type PaymentStatus } from '../api/paymentsApi';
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

/** The fee of a bill, asked from the bank; undefined amount means there is nothing to price yet. */
export function useBillFeeQuote(providerId: string, amount: number | undefined) {
  return useQuery({
    queryKey: ['fee', 'bill', providerId, amount],
    queryFn: amount === undefined ? skipToken : () => paymentsApi.billFee(providerId, amount),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function usePayBill() {
  return usePaymentMutation(paymentsApi.payBill);
}

/**
 * Follows an accepted bill until the provider answers. The money is held at once, so a refusal brings it back:
 * balances are refreshed again when the result is known, together with the cashback it earned.
 */
export function useBillPaymentResult(accepted: Payment): Payment {
  const queryClient = useQueryClient();
  const { data: payment } = useQuery({
    queryKey: ['payments', accepted.id],
    queryFn: () => paymentsApi.payment(accepted.id),
    initialData: accepted,
    refetchInterval: ({ state }) => POLL_MS[state.data?.status ?? 'PROCESSING'] ?? false,
  });
  const settled = payment.status === 'COMPLETED' || payment.status === 'FAILED';

  useEffect(() => {
    if (settled) {
      void refreshAfterPayment(queryClient);
    }
  }, [settled, queryClient]);

  return payment;
}
