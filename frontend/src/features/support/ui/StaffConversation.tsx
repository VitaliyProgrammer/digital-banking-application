import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth/model/AuthContext';
import { currentLanguage } from '@/shared/i18n/i18n';
import { useRequestErrorText } from '@/shared/lib/forms';
import { formatShortDateTime } from '@/shared/lib/kyivTime';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import type { TicketMessage } from '../api/supportApi';
import {
  useAskIfResolved,
  useResolveTicket,
  useStaffReadTicket,
  useStaffReply,
  useStaffTicket,
  useTakeTicket,
} from '../model/staffQueries';
import { useMarkRead } from '../model/useMarkRead';
import { ConversationNote } from './ConversationNote';
import { ConversationPanel } from './ConversationPanel';
import { ReplyForm } from './ReplyForm';
import styles from './StaffConversation.module.css';
import { TicketClientPanel } from './TicketClientPanel';

interface StaffConversationProps {
  ticketId: string;
  /** Called before the ticket leaves its list, so that it stays open. */
  onPin: () => void;
  onTaken: () => void;
  onResolved: () => void;
}

/** The bank's side of a ticket: take it, answer it, resolve it. Only the employee who took it may do the last two. */
export function StaffConversation({ ticketId, onPin, onTaken, onResolved }: StaffConversationProps) {
  const { t } = useTranslation();
  const requestErrorText = useRequestErrorText();
  const me = useCurrentUser();
  const { data: details, isError } = useStaffTicket(ticketId);
  const take = useTakeTicket(ticketId);
  const reply = useStaffReply(ticketId);
  const resolve = useResolveTicket(ticketId);
  const { mutate: markRead } = useStaffReadTicket(ticketId);
  const [quoted, setQuoted] = useState<TicketMessage | null>(null);
  const ask = useAskIfResolved(ticketId);
  const failure = take.error ?? ask.error ?? resolve.error;

  const ticket = details?.ticket;
  const mine = ticket?.status === 'IN_PROGRESS' && ticket.assigneeId === me.id;
  // Whoever only looks at the queue has not read it for the bank.
  useMarkRead(mine ? details?.messages : undefined, 'staff', markRead);

  return (
    <>
      <ConversationPanel
        details={details}
        failed={isError}
        viewer="staff"
        onQuote={mine ? setQuoted : undefined}
      >
        {failure && <FormAlert tone="error">{requestErrorText(failure)}</FormAlert>}
        {ticket?.status === 'OPEN' && (
          <ConversationNote
            action={
              <Button
                loading={take.isPending}
                onClick={() => {
                  onPin();
                  take.mutate(undefined, { onSuccess: onTaken });
                }}
              >
                {t('staffSupport.take')}
              </Button>
            }
          >
            {t('staffSupport.takeNote')}
          </ConversationNote>
        )}
        {ticket?.status === 'IN_PROGRESS' && !mine && (
          <ConversationNote>{t('staffSupport.someoneElse')}</ConversationNote>
        )}
        {ticket?.status === 'RESOLVED' && <ConversationNote>{t('staffSupport.resolved')}</ConversationNote>}
        {mine && (
          <>
            <ReplyForm
              ticketId={ticketId}
              reply={reply}
              viewer="staff"
              quoted={quoted}
              onQuoteEnd={() => setQuoted(null)}
              note={t('staffSupport.safety')}
            />
            <ConversationNote
              action={
                <div className={styles.actions}>
                  {!ticket.closesAt && (
                    <Button
                      variant="soft"
                      loading={ask.isPending}
                      onClick={() => ask.mutate(t('support.resolution.question'))}
                    >
                      {t('staffSupport.ask')}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    loading={resolve.isPending}
                    onClick={() => resolve.mutate(undefined, { onSuccess: onResolved })}
                  >
                    {t('staffSupport.resolve')}
                  </Button>
                </div>
              }
            >
              {ticket.closesAt
                ? t('staffSupport.waiting', {
                    time: formatShortDateTime(new Date(ticket.closesAt), currentLanguage()),
                  })
                : t('staffSupport.resolveNote')}
            </ConversationNote>
          </>
        )}
      </ConversationPanel>
      {mine && <TicketClientPanel ticketId={ticketId} />}
    </>
  );
}
