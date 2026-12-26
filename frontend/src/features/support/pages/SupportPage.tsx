import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage } from '@/shared/ui/Panel/Panel';
import { useTickets } from '../model/queries';
import { Conversation } from '../ui/Conversation';
import { NewTicketForm } from '../ui/NewTicketForm';
import { SupportLayout } from '../ui/SupportLayout';
import { TicketList } from '../ui/TicketList';
import styles from './SupportPage.module.css';

const TICKET_PARAM = 'ticket';
const NEW_TICKET = 'new';

/**
 * The client's tickets and the chosen one as a chat. The choice is in the address: /support?ticket=…, or
 * ?ticket=new for the form.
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
  const showNew = () => show(NEW_TICKET);

  if (tickets.data.length === 0) {
    return <NewTicketForm onOpened={show} />;
  }

  const asked = searchParams.get(TICKET_PARAM);
  const selected =
    asked === NEW_TICKET ? undefined : (tickets.data.find(({ id }) => id === asked) ?? tickets.data[0]);

  return (
    <SupportLayout
      opened={asked !== null}
      onBack={() => setSearchParams({})}
      list={<TicketList tickets={tickets.data} selectedId={selected?.id} onSelect={show} onNew={showNew} />}
    >
      {selected ? (
        <Conversation key={selected.id} ticketId={selected.id} onNew={showNew} />
      ) : (
        <NewTicketForm onOpened={show} />
      )}
    </SupportLayout>
  );
}
