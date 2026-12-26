import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRequestErrorText } from '@/shared/lib/forms';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import type { TicketMessage } from '../api/supportApi';
import { useConfirmResolved, useReadTicket, useReply, useTicket } from '../model/queries';
import { useMarkRead } from '../model/useMarkRead';
import { ConversationPanel } from './ConversationPanel';
import { ConversationNote } from './ConversationNote';
import { ReplyForm } from './ReplyForm';
import { ResolutionAnswer } from './ResolutionAnswer';

interface ConversationProps {
  ticketId: string;
  onNew: () => void;
  /** Called before the ticket leaves its list, so that it stays open. */
  onPin: () => void;
}

/** The client's side of a ticket. */
export function Conversation({ ticketId, onNew, onPin }: ConversationProps) {
  const { t } = useTranslation();
  const { data: details, isError } = useTicket(ticketId);
  const reply = useReply(ticketId);
  const [quoted, setQuoted] = useState<TicketMessage | null>(null);
  const { mutate: markRead } = useReadTicket(ticketId);
  useMarkRead(details?.messages, 'client', markRead);
  const confirm = useConfirmResolved(ticketId);
  const requestErrorText = useRequestErrorText();
  const closesAt = details?.ticket.closesAt;
  const status = details?.ticket.status;

  return (
    <ConversationPanel
      details={details}
      failed={isError}
      viewer="client"
      actions={
        closesAt && (
          <ResolutionAnswer
            closesAt={closesAt}
            sending={confirm.isPending ? 'yes' : reply.isPending ? 'no' : undefined}
            onYes={() => {
              onPin();
              confirm.mutate();
            }}
            onNo={() => reply.mutate({ message: t('support.resolution.noMessage'), replyToId: null })}
          />
        )
      }
      onQuote={status === 'RESOLVED' ? undefined : setQuoted}
    >
      {confirm.isError && <FormAlert tone="error">{requestErrorText(confirm.error)}</FormAlert>}
      {status === 'OPEN' && <ConversationNote>{t('support.conversation.waiting')}</ConversationNote>}
      {status === 'RESOLVED' ? (
        <ConversationNote
          success={t('support.conversation.resolved')}
          action={
            <Button variant="soft" onClick={onNew}>
              {t('support.list.new')}
            </Button>
          }
        >
          {t('support.conversation.moreQuestions')}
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
