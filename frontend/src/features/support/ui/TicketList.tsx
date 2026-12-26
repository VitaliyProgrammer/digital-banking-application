import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useEventTime } from '@/shared/lib/useEventTime';
import { useNow } from '@/shared/lib/useNow';
import { Button } from '@/shared/ui/Button/Button';
import { PlusIcon } from '@/shared/ui/icons';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import type { Ticket } from '../api/supportApi';
import styles from './TicketList.module.css';
import { TicketStatusPill } from './TicketStatusPill';

interface TicketListProps {
  tickets: Ticket[];
  /** Undefined while a new ticket is being written. */
  selectedId: string | undefined;
  onSelect: (ticketId: string) => void;
  onNew: () => void;
}

export function TicketList({ tickets, selectedId, onSelect, onNew }: TicketListProps) {
  const { t } = useTranslation();
  const eventTime = useEventTime(useNow());

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('support.list.title')}</PanelTitle>
      <Button variant="soft" fullWidth onClick={onNew}>
        <PlusIcon />
        {t('support.list.new')}
      </Button>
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
    </Panel>
  );
}
