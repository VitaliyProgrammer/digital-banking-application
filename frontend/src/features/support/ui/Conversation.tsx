import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { groupByKyivDay } from '@/shared/lib/kyivDays';
import { formatTime } from '@/shared/lib/kyivTime';
import { useDayTitle } from '@/shared/lib/useDayTitle';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Button } from '@/shared/ui/Button/Button';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { useTicket } from '../model/queries';
import styles from './Conversation.module.css';
import { ReplyForm } from './ReplyForm';
import { TicketStatusPill } from './TicketStatusPill';

interface ConversationProps {
  ticketId: string;
  onNew: () => void;
}

/** One ticket as a chat: the client on the right, the bank on the left. */
export function Conversation({ ticketId, onNew }: ConversationProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const dayTitle = useDayTitle();
  const details = useTicket(ticketId);
  const messagesRef = useRef<HTMLDivElement>(null);
  const count = details.data?.messages.length;

  // The newest message is the one to read. The list is laid out from the bottom, so that is its zero.
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = 0;
    }
  }, [count]);

  if (!details.data) {
    return (
      <Panel className={styles.panel}>
        {details.isError ? (
          <PanelMessage>{t('support.conversation.loadFailed')}</PanelMessage>
        ) : (
          <BrandLoader area="section" />
        )}
      </Panel>
    );
  }

  const { ticket, messages } = details.data;

  return (
    <Panel className={styles.panel}>
      <div className={styles.header}>
        <PanelTitle className={styles.subject}>{ticket.subject}</PanelTitle>
        <TicketStatusPill status={ticket.status} />
      </div>

      <div
        ref={messagesRef}
        className={styles.messages}
        role="log"
        aria-label={t('support.conversation.messages')}
        // Scrolled with the arrows too.
        tabIndex={0}
      >
        <div className={styles.days}>
          {' '}
          {groupByKyivDay(messages, ({ createdAt }) => createdAt).map(({ key, day, entries }) => (
            <div key={key} className={styles.day}>
              <span className={styles.date}>{dayTitle(day)}</span>
              {entries.map((message) => (
                <div
                  key={message.id}
                  className={cn(styles.message, message.fromStaff ? styles.bank : styles.own)}
                >
                  <span className={styles.author}>
                    {message.fromStaff ? t('support.conversation.bank') : t('support.conversation.you')}
                  </span>
                  <p className={styles.body}>{message.body}</p>
                  <time className={styles.time} dateTime={message.createdAt}>
                    {formatTime(new Date(message.createdAt), language)}
                  </time>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {ticket.status === 'OPEN' && <p className={styles.note}>{t('support.conversation.waiting')}</p>}
      {ticket.status === 'RESOLVED' ? (
        <div className={styles.resolved}>
          <p className={styles.note}>{t('support.conversation.resolved')}</p>
          <Button variant="soft" onClick={onNew}>
            {t('support.list.new')}
          </Button>
        </div>
      ) : (
        <ReplyForm ticketId={ticket.id} />
      )}
    </Panel>
  );
}
