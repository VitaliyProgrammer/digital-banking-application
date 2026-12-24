import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { spendingApi } from '../api/spendingApi';

export function useSpending(from: string, to: string, cardId?: string) {
  return useQuery({
    queryKey: ['spending', from, to, cardId ?? 'all'],
    queryFn: () => spendingApi.get(from, to, cardId),
    // While another month loads, the chart keeps the previous one instead of flashing empty.
    placeholderData: keepPreviousData,
  });
}
