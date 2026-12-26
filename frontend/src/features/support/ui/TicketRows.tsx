import { cn } from '@/shared/lib/cn';
import { useEventTime } from '@/shared/lib/useEventTime';
import { useNow } from '@/shared/lib/useNow';
import type { Ticket } from '../api/supportApi';
import styles from './TicketRows.module.css';
import { TicketStatusPill } from './TicketStatusPill';

interface TicketRowsProps {
  tickets: Ticket[];
  selectedId: string | undefined;
  onSelect: (ticketId: string) => void;
}

export function TicketRows({ tickets, selectedId, onSelect }: TicketRowsProps) {
  const eventTime = useEventTime(useNow());

  return (
    <ul className={styles.list}>
      {tickets.map((ticket) => (
        <li key={ticket.id}>
          <button
            type="button"
            className={cn(styles.ticket, ticket.id === selectedId && styles.chosen)}
            aria-current={ticket.id === selectedId || undefined}
            onClick={() => onSelect(ticket.id)}
          >
            <span className={styles.subject}>{ticket.subject}</span>
            <span className={styles.meta}>
              <TicketStatusPill status={ticket.status} />
              <span>{eventTime(ticket.updatedAt)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
