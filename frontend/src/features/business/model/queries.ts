import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cardKeys } from '@/features/cards/model/queries';
import { refreshAfterPayment } from '@/features/payments/model/usePaymentMutation';
import { businessApi } from '../api/businessApi';

/** Every key starts with 'business': any payment refreshes the balances, the incomes and the taxes together. */
const businessKeys = {
  all: ['business'] as const,
  incomes: ['business', 'incomes'] as const,
  taxPeriods: ['business', 'tax-periods'] as const,
};

export function useBusiness() {
  return useQuery({ queryKey: businessKeys.all, queryFn: businessApi.find });
}

export function useBusinessIncomes() {
  return useQuery({ queryKey: businessKeys.incomes, queryFn: businessApi.incomes });
}

export function useTaxPeriods() {
  return useQuery({ queryKey: businessKeys.taxPeriods, queryFn: businessApi.taxPeriods });
}

export function useOpenBusiness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: businessApi.open,
    onSuccess: () =>
      Promise.all([
        refreshAfterPayment(queryClient),
        queryClient.invalidateQueries({ queryKey: cardKeys.all }),
      ]),
  });
}

export function useTaxAutoPay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: businessApi.setAutoPay,
    onSuccess: (business) => queryClient.setQueryData(businessKeys.all, business),
  });
}

export function usePayTax() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: businessApi.payTax,
    onSuccess: () => refreshAfterPayment(queryClient),
  });
}
