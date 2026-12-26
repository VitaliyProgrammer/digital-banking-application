import type { TicketStatus } from '../api/supportApi';

export type StaffList = Extract<TicketStatus, 'OPEN' | 'IN_PROGRESS'>;

export const STAFF_LISTS: readonly StaffList[] = ['OPEN', 'IN_PROGRESS'];
