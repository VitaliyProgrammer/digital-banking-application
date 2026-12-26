import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import { useReply, useTicket } from '../model/queries';
import { ConversationPanel } from './ConversationPanel';
import { ConversationNote } from './ConversationNote';
import { ReplyForm } from './ReplyForm';

interface ConversationProps {
  ticketId: string;
  onNew: () => void;
}

/** The client's side of a ticket. */
export function Conversation({ ticketId, onNew }: ConversationProps) {
  const { t } = useTranslation();
  const { data: details, isError } = useTicket(ticketId);
  const reply = useReply(ticketId);
  const status = details?.ticket.status;

  return (
    <ConversationPanel details={details} failed={isError} viewer="client">
      {status === 'OPEN' && <ConversationNote>{t('support.conversation.waiting')}</ConversationNote>}
      {status === 'RESOLVED' ? (
        <ConversationNote
          action={
            <Button variant="soft" onClick={onNew}>
              {t('support.list.new')}
            </Button>
          }
        >
          {t('support.conversation.resolved')}
        </ConversationNote>
      ) : (
        <ReplyForm reply={reply} note={t('support.safety')} />
      )}
    </ConversationPanel>
  );
}
