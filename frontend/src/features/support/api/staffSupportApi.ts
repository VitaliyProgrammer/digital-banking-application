import type { Account } from '@/features/accounts/api/accountsApi';
import type { User } from '@/features/auth/api/authApi';
import { request } from '@/shared/api/http';
import type { Page } from '@/shared/api/page';
import type { Reply, Ticket, TicketDetails, TicketStatus } from './supportApi';

const TICKETS_SHOWN = 100;

/** The client of a ticket, as the employee who took it may see them. */
export interface TicketClient {
  client: User;
  accounts: Account[];
}

/** The other side of the conversation: for the bank's employees only. */
export const staffSupportApi = {
  /** Oldest first: who has waited the longest is answered first. The resolved ones are newest first. */
  list: (status: TicketStatus) =>
    request<Page<Ticket>>(`/admin/support/tickets?status=${status}&size=${TICKETS_SHOWN}`),

  get: (ticketId: string) => request<TicketDetails>(`/admin/support/tickets/${ticketId}`),

  /** From now on only this employee answers. */
  take: (ticketId: string) =>
    request<TicketDetails>(`/admin/support/tickets/${ticketId}/take`, { method: 'POST' }),

  reply: (ticketId: string, reply: Reply) =>
    request<TicketDetails>(`/admin/support/tickets/${ticketId}/messages`, {
      method: 'POST',
      body: reply,
    }),

  /** The client's messages up to this one are seen. */
  markRead: (ticketId: string, messageId: string) =>
    request<TicketDetails>(`/admin/support/tickets/${ticketId}/read`, {
      method: 'POST',
      body: { messageId },
    }),

  /** The question is a message; the client answers it with a button. */
  askIfResolved: (ticketId: string, question: Reply) =>
    request<TicketDetails>(`/admin/support/tickets/${ticketId}/ask-resolved`, {
      method: 'POST',
      body: question,
    }),

  resolve: (ticketId: string) =>
    request<TicketDetails>(`/admin/support/tickets/${ticketId}/resolve`, { method: 'POST' }),

  /** Every look at a client's accounts is written to the bank's audit log. */
  client: (ticketId: string) => request<TicketClient>(`/admin/support/tickets/${ticketId}/client`),
};
