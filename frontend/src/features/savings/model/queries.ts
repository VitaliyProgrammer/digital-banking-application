import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { paymentsApi } from '@/features/payments/api/paymentsApi';
import { usePaymentMutation } from '@/features/payments/model/usePaymentMutation';
import { savingsApi } from '../api/savingsApi';

const savingsKey = ['savings'] as const;

export function useSavingsJars() {
  return useQuery({ queryKey: savingsKey, queryFn: savingsApi.list });
}

export function useSavingsRates() {
  return useQuery({ queryKey: ['savings-rates'], queryFn: savingsApi.rates, staleTime: Infinity });
}

export function useOpenJar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: savingsApi.open,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: savingsKey }),
  });
}

/** Moves money between a jar and the client's account, either way. */
export function useJarTransfer() {
  return usePaymentMutation(paymentsApi.savingsTransfer);
}
