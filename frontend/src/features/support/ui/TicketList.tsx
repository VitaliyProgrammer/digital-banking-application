import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import { PlusIcon } from '@/shared/ui/icons';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import type { Ticket } from '../api/supportApi';
import styles from './TicketList.module.css';
import { TicketRows } from './TicketRows';

interface TicketListProps {
  tickets: Ticket[];
  /** Undefined while a new ticket is being written. */
  selectedId: string | undefined;
  onSelect: (ticketId: string) => void;
  onNew: () => void;
}

/** The client's own tickets. */
export function TicketList({ tickets, selectedId, onSelect, onNew }: TicketListProps) {
  const { t } = useTranslation();

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('support.list.title')}</PanelTitle>
      <Button variant="soft" fullWidth onClick={onNew}>
        <PlusIcon />
        {t('support.list.new')}
      </Button>
      <TicketRows tickets={tickets} selectedId={selectedId} onSelect={onSelect} />
    </Panel>
  );
}
