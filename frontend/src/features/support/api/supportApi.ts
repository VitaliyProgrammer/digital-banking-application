import { request } from '@/shared/api/http';

/** RESOLVED is final: a new question is a new ticket. */
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface Ticket {
  id: string;
  subject: string;
  status: TicketStatus;
  /** The employee who took it; null while in the queue. */
  assigneeId: string | null;
  /** Set while the client is asked "is it resolved?": without an answer the ticket closes at this time. */
  closesAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  fromStaff: boolean;
  body: string;
  /** The earlier message this one answers. */
  replyToId: string | null;
  /** Whether the other side has seen it. */
  read: boolean;
  createdAt: string;
}

export interface TicketDetails {
  ticket: Ticket;
  /** Oldest first. */
  messages: TicketMessage[];
}

export interface Reply {
  message: string;
  replyToId: string | null;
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

  reply: (ticketId: string, reply: Reply) =>
    request<TicketDetails>(`/support/tickets/${ticketId}/messages`, { method: 'POST', body: reply }),

  /** "Yes, it is resolved." To say no is to write a message. */
  confirmResolved: (ticketId: string) =>
    request<TicketDetails>(`/support/tickets/${ticketId}/resolve`, { method: 'POST' }),

  /** The support's messages up to this one are seen. */
  markRead: (ticketId: string, messageId: string) =>
    request<TicketDetails>(`/support/tickets/${ticketId}/read`, { method: 'POST', body: { messageId } }),
};
