import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage } from '@/shared/ui/Panel/Panel';
import { useTickets } from '../model/queries';
import { Conversation } from '../ui/Conversation';
import { NewTicketForm } from '../ui/NewTicketForm';
import { SupportLayout } from '../ui/SupportLayout';
import { TicketList, type ClientList } from '../ui/TicketList';
import styles from './SupportPage.module.css';

const TICKET_PARAM = 'ticket';
const LIST_PARAM = 'list';
const NEW_TICKET = 'new';

/**
 * The client's tickets and the chosen one as a chat. The choice is in the address: /support?ticket=…, or
 * ?ticket=new for the form; the resolved ones are under ?list=archive.
 */
export function SupportPage() {
  const { t } = useTranslation();
  const tickets = useTickets();
  const [searchParams, setSearchParams] = useSearchParams();

  if (tickets.isError && !tickets.data) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('support.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (!tickets.data) {
    return <BrandLoader area="section" />;
  }

  const show = (ticket: string) => setSearchParams({ [TICKET_PARAM]: ticket });
  const showList = (next: ClientList) => setSearchParams(next === 'archive' ? { [LIST_PARAM]: next } : {});
  const showNew = () => show(NEW_TICKET);

  if (tickets.data.length === 0) {
    return <NewTicketForm onOpened={show} />;
  }

  const asked = searchParams.get(TICKET_PARAM);
  const askedTicket = tickets.data.find(({ id }) => id === asked);
  // An opened ticket shows the list it belongs to, so a ticket just resolved is found in the archive.
  const archived = askedTicket
    ? askedTicket.status === 'RESOLVED'
    : searchParams.get(LIST_PARAM) === 'archive';
  const list: ClientList = archived ? 'archive' : 'active';
  const shown = tickets.data.filter(({ status }) => (status === 'RESOLVED') === archived);
  const selected = asked === NEW_TICKET ? undefined : (askedTicket ?? shown[0]);

  return (
    <SupportLayout
      opened={asked !== null}
      onBack={() => showList(list)}
      list={
        <TicketList
          tickets={shown}
          list={list}
          onListChange={showList}
          selectedId={selected?.id}
          onSelect={show}
          onNew={showNew}
        />
      }
    >
      {selected ? (
        <Conversation
          key={selected.id}
          ticketId={selected.id}
          onNew={showNew}
          onPin={() => show(selected.id)}
        />
      ) : (
        <NewTicketForm onOpened={show} />
      )}
    </SupportLayout>
  );
}
