import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { cashbackApi } from '../api/cashbackApi';

export function useCurrentCashback() {
  return useQuery({ queryKey: ['cashback', 'current'], queryFn: cashbackApi.currentMonth });
}

export function useCashback(period: string) {
  return useQuery({
    queryKey: ['cashback', period],
    queryFn: () => cashbackApi.month(period),
    // While another month loads, the page keeps the previous one instead of flashing empty.
    placeholderData: keepPreviousData,
  });
}
