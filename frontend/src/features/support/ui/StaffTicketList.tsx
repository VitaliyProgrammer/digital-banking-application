import { useTranslation } from 'react-i18next';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import type { Ticket, TicketStatus } from '../api/supportApi';
import { STAFF_LISTS } from '../model/staffLists';
import styles from './TicketList.module.css';
import { TicketRows } from './TicketRows';

interface StaffTicketListProps {
  list: TicketStatus;
  onListChange: (list: TicketStatus) => void;
  /** Undefined while they are on their way. */
  tickets: Ticket[] | undefined;
  failed: boolean;
  selectedId: string | undefined;
  onSelect: (ticketId: string) => void;
}

/** The queue of every client's tickets, the ones already taken and the archive. */
export function StaffTicketList(props: StaffTicketListProps) {
  const { list, onListChange, tickets, failed, selectedId, onSelect } = props;
  const { t } = useTranslation();

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('staffSupport.list.title')}</PanelTitle>
      <SegmentedControl
        name="staffList"
        aria-label={t('staffSupport.list.title')}
        segments={STAFF_LISTS.map((value) => ({ value, label: t(`staffSupport.list.${value}`) }))}
        value={list}
        onChange={onListChange}
      />
      {!tickets &&
        (failed ? <PanelMessage>{t('support.loadFailed')}</PanelMessage> : <BrandLoader area="section" />)}
      {tickets?.length === 0 && <PanelMessage>{t(`staffSupport.empty.${list}`)}</PanelMessage>}
      {tickets && tickets.length > 0 && (
        <TicketRows tickets={tickets} selectedId={selectedId} onSelect={onSelect} />
      )}
    </Panel>
  );
}
