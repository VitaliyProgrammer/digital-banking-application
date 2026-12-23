import { request, requestFile } from '@/shared/api/http';

export const receiptsApi = {
  download: (paymentId: string) => requestFile(`/payments/${paymentId}/receipt`),

  sendByEmail: (paymentId: string) =>
    request<undefined>(`/payments/${paymentId}/receipt/email`, { method: 'POST' }),
};
