import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import type { TicketMessage } from '../api/supportApi';
import { useReadTicket, useReply, useTicket } from '../model/queries';
import { useMarkRead } from '../model/useMarkRead';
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
  const [quoted, setQuoted] = useState<TicketMessage | null>(null);
  const { mutate: markRead } = useReadTicket(ticketId);
  useMarkRead(details?.messages, 'client', markRead);
  const status = details?.ticket.status;

  return (
    <ConversationPanel
      details={details}
      failed={isError}
      viewer="client"
      onQuote={status === 'RESOLVED' ? undefined : setQuoted}
    >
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
        <ReplyForm
          ticketId={ticketId}
          reply={reply}
          viewer="client"
          quoted={quoted}
          onQuoteEnd={() => setQuoted(null)}
          note={t('support.safety')}
        />
      )}
    </ConversationPanel>
  );
}
