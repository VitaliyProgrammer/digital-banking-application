import { useSearchParams } from 'react-router';
import type { TicketStatus } from '../api/supportApi';
import { STAFF_LISTS } from '../model/staffLists';
import { useStaffTickets } from '../model/staffQueries';
import { StaffConversation } from '../ui/StaffConversation';
import { StaffTicketList } from '../ui/StaffTicketList';
import { SupportLayout } from '../ui/SupportLayout';

const LIST_PARAM = 'list';
const TICKET_PARAM = 'ticket';

/** The support desk of the bank: /staff/support?list=IN_PROGRESS&ticket=… */
export function StaffSupportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const list = STAFF_LISTS.find((value) => value === searchParams.get(LIST_PARAM)) ?? 'OPEN';
  const tickets = useStaffTickets(list);

  const show = (nextList: TicketStatus, ticketId?: string) =>
    setSearchParams({ [LIST_PARAM]: nextList, ...(ticketId && { [TICKET_PARAM]: ticketId }) });

  // The asked ticket stays open even when it has left the list: another employee may have just taken it.
  const asked = searchParams.get(TICKET_PARAM);
  const selectedId = asked ?? tickets.data?.content[0]?.id;

  return (
    <SupportLayout
      opened={asked !== null}
      onBack={() => show(list)}
      list={
        <StaffTicketList
          list={list}
          onListChange={(next) => show(next)}
          tickets={tickets.data?.content}
          failed={tickets.isError}
          selectedId={selectedId}
          onSelect={(ticketId) => show(list, ticketId)}
        />
      }
    >
      {selectedId && (
        <StaffConversation
          key={selectedId}
          ticketId={selectedId}
          onPin={() => show(list, selectedId)}
          onTaken={() => show('IN_PROGRESS', selectedId)}
          onResolved={() => show('IN_PROGRESS')}
        />
      )}
    </SupportLayout>
  );
}
