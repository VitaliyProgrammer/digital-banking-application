import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accountKeys } from '@/features/accounts/model/queries';
import { creditApplicationsApi } from '../api/creditApplicationsApi';
import { creditLineApi } from '../api/creditLineApi';

/** The statements are under the line, so refreshing the line refreshes them too. */
export const creditKeys = {
  line: ['credit-line'] as const,
  statements: ['credit-line', 'statements'] as const,
  applications: ['credit-applications'] as const,
};

export function useCreditLine() {
  return useQuery({ queryKey: creditKeys.line, queryFn: creditLineApi.find });
}

export function useCreditStatements() {
  return useQuery({ queryKey: creditKeys.statements, queryFn: creditLineApi.statements });
}

export function useCreditApplications() {
  return useQuery({ queryKey: creditKeys.applications, queryFn: creditApplicationsApi.list });
}

/** An approval puts the limit on the account in the same moment, so the line and the accounts are asked for again. */
export function useApplyForCredit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: creditApplicationsApi.apply,
    onSuccess: () =>
      Promise.all(
        [creditKeys.applications, creditKeys.line, accountKeys.all, ['notifications']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
