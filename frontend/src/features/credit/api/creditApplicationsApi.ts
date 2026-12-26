import { request } from '@/shared/api/http';

export type CreditApplicationStatus = 'MANUAL_REVIEW' | 'APPROVED' | 'DECLINED';

export interface CreditApplication {
  id: string;
  requestedLimit: number;
  approvedLimit: number | null;
  status: CreditApplicationStatus;
  /** Why the bank decided so, in its own words. */
  reasons: string[];
  /** What the employee wrote, when a person decided. */
  decisionComment: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export const creditApplicationsApi = {
  /** Newest first. */
  list: () => request<CreditApplication[]>('/credit-applications'),
  /** Answered at once: approved, declined, or left for an employee. */
  apply: (requestedLimit: number) =>
    request<CreditApplication>('/credit-applications', { method: 'POST', body: { requestedLimit } }),
};
