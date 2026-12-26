import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import { PlusIcon } from '@/shared/ui/icons';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import type { Ticket } from '../api/supportApi';
import styles from './TicketList.module.css';
import { TicketRows } from './TicketRows';

export type ClientList = 'active' | 'archive';

const LISTS: readonly ClientList[] = ['active', 'archive'];

interface TicketListProps {
  /** Of the shown list only. */
  tickets: Ticket[];
  list: ClientList;
  onListChange: (list: ClientList) => void;
  /** Undefined while a new ticket is being written. */
  selectedId: string | undefined;
  onSelect: (ticketId: string) => void;
  onNew: () => void;
}

/** The client's own tickets: the ones going on and the resolved ones. */
export function TicketList({ tickets, list, onListChange, selectedId, onSelect, onNew }: TicketListProps) {
  const { t } = useTranslation();

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('support.list.title')}</PanelTitle>
      <Button variant="soft" fullWidth onClick={onNew}>
        <PlusIcon />
        {t('support.list.new')}
      </Button>
      <SegmentedControl
        name="ticketList"
        aria-label={t('support.list.title')}
        segments={LISTS.map((value) => ({ value, label: t(`support.list.${value}`) }))}
        value={list}
        onChange={onListChange}
      />
      {tickets.length === 0 ? (
        <PanelMessage>{t(`support.empty.${list}`)}</PanelMessage>
      ) : (
        <TicketRows tickets={tickets} selectedId={selectedId} onSelect={onSelect} />
      )}
    </Panel>
  );
}
