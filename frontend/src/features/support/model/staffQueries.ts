import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { staffSupportApi } from '../api/staffSupportApi';
import type { Reply, TicketDetails, TicketStatus } from '../api/supportApi';
import { conversationRefresh } from './queries';

const QUEUE_REFRESH_MS = 15_000;

const staffKeys = {
  lists: ['staff-support', 'tickets'] as const,
  list: (status: TicketStatus) => ['staff-support', 'tickets', status] as const,
  ticket: (ticketId: string) => ['staff-support', 'ticket', ticketId] as const,
  client: (ticketId: string) => ['staff-support', 'client', ticketId] as const,
};

export function useStaffTickets(status: TicketStatus) {
  return useQuery({
    queryKey: staffKeys.list(status),
    queryFn: () => staffSupportApi.list(status),
    refetchInterval: QUEUE_REFRESH_MS,
  });
}

export function useStaffTicket(ticketId: string) {
  return useQuery({
    queryKey: staffKeys.ticket(ticketId),
    queryFn: () => staffSupportApi.get(ticketId),
    refetchInterval: ({ state }) => conversationRefresh(state.data),
  });
}

function useTicketAction<Variables>(
  ticketId: string,
  send: (variables: Variables) => Promise<TicketDetails>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (details) => {
      queryClient.setQueryData(staffKeys.ticket(ticketId), details);
      return queryClient.invalidateQueries({ queryKey: staffKeys.lists });
    },
    // Refused: somebody else was faster, so show the ticket as it is now.
    onError: () => queryClient.invalidateQueries({ queryKey: staffKeys.ticket(ticketId) }),
  });
}

export const useTakeTicket = (ticketId: string) =>
  useTicketAction<undefined>(ticketId, () => staffSupportApi.take(ticketId));

export const useStaffReply = (ticketId: string) =>
  useTicketAction<Reply>(ticketId, (reply) => staffSupportApi.reply(ticketId, reply));

export const useAskIfResolved = (ticketId: string) =>
  useTicketAction<string>(ticketId, (message) =>
    staffSupportApi.askIfResolved(ticketId, { message, replyToId: null }),
  );

export const useResolveTicket = (ticketId: string) =>
  useTicketAction<undefined>(ticketId, () => staffSupportApi.resolve(ticketId));

export function useStaffReadTicket(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: string) => staffSupportApi.markRead(ticketId, messageId),
    onSuccess: (details) => queryClient.setQueryData(staffKeys.ticket(ticketId), details),
  });
}

/** Asked only when the employee opens it, and never again by itself: the bank writes down every look. */
export function useTicketClient(ticketId: string, opened: boolean) {
  return useQuery({
    queryKey: staffKeys.client(ticketId),
    queryFn: () => staffSupportApi.client(ticketId),
    enabled: opened,
    staleTime: Infinity,
  });
}
