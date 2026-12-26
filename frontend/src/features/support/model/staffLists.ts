import type { TicketStatus } from '../api/supportApi';

/** The queue, the tickets being handled and the archive. */
export const STAFF_LISTS: readonly TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];
