import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { saveFile } from '@/shared/lib/saveFile';
import { receiptsApi, type ReceiptKind } from '../api/receiptsApi';

const RECEIPTS_PAGE_SIZE = 20;

/** Under 'receipts', so every new payment refreshes the history. */
export function useReceipts(kind: ReceiptKind | undefined) {
  return useInfiniteQuery({
    queryKey: ['receipts', kind ?? 'ALL'],
    queryFn: ({ pageParam }) => receiptsApi.list(kind, pageParam, RECEIPTS_PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
    select: (data) => data.pages.flatMap((page) => page.content),
  });
}

/** The PDF to look at. Never cached: it has personal data and is one request away. */
export function useReceiptFile(paymentId: string) {
  return useQuery({
    queryKey: ['receipt-file', paymentId],
    queryFn: () => receiptsApi.download(paymentId),
    gcTime: 0,
    staleTime: Infinity,
  });
}

export function useReceiptDownload(paymentId: string) {
  return useMutation({
    mutationFn: () => receiptsApi.download(paymentId),
    onSuccess: ({ content, fileName }) => saveFile(content, fileName),
  });
}
