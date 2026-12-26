import { request } from '@/shared/api/http';

/** RESOLVED is final: a new question is a new ticket. */
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface Ticket {
  id: string;
  subject: string;
  status: TicketStatus;
  /** The employee who took it; null while in the queue. */
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  fromStaff: boolean;
  body: string;
  createdAt: string;
}

export interface TicketDetails {
  ticket: Ticket;
  /** Oldest first. */
  messages: TicketMessage[];
}

export interface NewTicket {
  subject: string;
  message: string;
}

export const supportApi = {
  /** Newest first. */
  list: () => request<Ticket[]>('/support/tickets'),

  get: (ticketId: string) => request<TicketDetails>(`/support/tickets/${ticketId}`),

  open: (ticket: NewTicket) => request<TicketDetails>('/support/tickets', { method: 'POST', body: ticket }),

  reply: (ticketId: string, message: string) =>
    request<TicketDetails>(`/support/tickets/${ticketId}/messages`, { method: 'POST', body: { message } }),
};
