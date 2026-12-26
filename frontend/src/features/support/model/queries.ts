import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { supportApi, type Reply, type TicketDetails } from '../api/supportApi';

/** An answer appears by itself while the page is open. */
const CONVERSATION_REFRESH_MS = 10_000;
const LIST_REFRESH_MS = 30_000;

/** Nothing is ever added to a resolved ticket, so it is not asked for again. */
export function conversationRefresh(details: TicketDetails | undefined): number | false {
  return details?.ticket.status === 'RESOLVED' ? false : CONVERSATION_REFRESH_MS;
}

const supportKeys = {
  list: ['support', 'tickets'] as const,
  ticket: (ticketId: string) => ['support', 'ticket', ticketId] as const,
};

/** The bank answers with the whole conversation, so it needs no second request; the list does. */
function saveConversation(queryClient: QueryClient, details: TicketDetails) {
  queryClient.setQueryData(supportKeys.ticket(details.ticket.id), details);
  return queryClient.invalidateQueries({ queryKey: supportKeys.list });
}

export function useTickets() {
  return useQuery({
    queryKey: supportKeys.list,
    queryFn: supportApi.list,
    refetchInterval: LIST_REFRESH_MS,
  });
}

export function useTicket(ticketId: string) {
  return useQuery({
    queryKey: supportKeys.ticket(ticketId),
    queryFn: () => supportApi.get(ticketId),
    refetchInterval: ({ state }) => conversationRefresh(state.data),
  });
}

export function useOpenTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: supportApi.open,
    onSuccess: (details) => saveConversation(queryClient, details),
  });
}

export function useReply(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reply: Reply) => supportApi.reply(ticketId, reply),
    onSuccess: (details) => saveConversation(queryClient, details),
    // The ticket may have been resolved a moment ago: show it as it is now.
    onError: () => queryClient.invalidateQueries({ queryKey: supportKeys.ticket(ticketId) }),
  });
}

export function useConfirmResolved(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => supportApi.confirmResolved(ticketId),
    onSuccess: (details) => saveConversation(queryClient, details),
    onError: () => queryClient.invalidateQueries({ queryKey: supportKeys.ticket(ticketId) }),
  });
}

export function useReadTicket(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: string) => supportApi.markRead(ticketId, messageId),
    onSuccess: (details) => queryClient.setQueryData(supportKeys.ticket(ticketId), details),
  });
}
