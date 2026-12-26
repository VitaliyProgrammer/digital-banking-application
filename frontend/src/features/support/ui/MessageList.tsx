import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { groupByKyivDay } from '@/shared/lib/kyivDays';
import { formatTime } from '@/shared/lib/kyivTime';
import { useDayTitle } from '@/shared/lib/useDayTitle';
import { ReplyIcon } from '@/shared/ui/icons';
import type { TicketMessage } from '../api/supportApi';
import styles from './MessageList.module.css';
import { DeliveryMark } from './DeliveryMark';
import { MessageQuote } from './MessageQuote';
import { useAuthorOf, type Viewer } from './useAuthorOf';

interface MessageListProps {
  ticketId: string;
  messages: TicketMessage[];
  /** Only their own messages show whether they were seen. */
  viewer: Viewer;
  /** Shown inside the newest message. */
  actions?: ReactNode;
  onQuote?: ((message: TicketMessage) => void) | undefined;
}

/** A conversation by Kyiv days, scrolled to its newest message. */
export function MessageList({ ticketId, messages, viewer, actions, onQuote }: MessageListProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const dayTitle = useDayTitle();
  const authorOf = useAuthorOf(viewer, ticketId);
  const [foundId, setFoundId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // The list is laid out from the bottom, so the newest message is at its zero.
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [messages.length]);

  const showOriginal = (messageId: string) => {
    listRef.current?.querySelector(`[data-message="${messageId}"]`)?.scrollIntoView({ block: 'nearest' });
    setFoundId(messageId);
  };

  return (
    <div
      ref={listRef}
      className={styles.messages}
      role="log"
      aria-label={t('support.conversation.messages')}
      // Scrolled with the arrows too.
      tabIndex={0}
    >
      <div className={styles.days}>
        {groupByKyivDay(messages, ({ createdAt }) => createdAt).map(({ key, day, entries }) => (
          <div key={key} className={styles.day}>
            <span className={styles.date}>{dayTitle(day)}</span>
            {entries.map((message) => {
              const own = message.fromStaff === (viewer === 'staff');
              const original = messages.find(({ id }) => id === message.replyToId);
              return (
                <div key={message.id} className={cn(styles.row, !message.fromStaff && styles.clientRow)}>
                  <div
                    data-message={message.id}
                    className={cn(
                      styles.message,
                      message.fromStaff ? styles.staff : styles.client,
                      message.id === foundId && styles.found,
                    )}
                    onAnimationEnd={() => setFoundId(null)}
                  >
                    <span className={styles.author}>{authorOf(message)}</span>
                    {original && (
                      <button
                        type="button"
                        className={styles.original}
                        onClick={() => showOriginal(original.id)}
                      >
                        <MessageQuote author={authorOf(original)} text={original.body} />
                      </button>
                    )}
                    <p className={styles.body}>{message.body}</p>
                    {message === messages.at(-1) && actions}
                    <span className={styles.meta}>
                      <time dateTime={message.createdAt}>
                        {formatTime(new Date(message.createdAt), language)}
                      </time>
                      {own && <DeliveryMark read={message.read} />}
                    </span>
                  </div>
                  {onQuote && (
                    <button
                      type="button"
                      className={styles.quote}
                      title={t('support.reply.quote')}
                      aria-label={t('support.reply.quoteText', { text: message.body })}
                      onClick={() => onQuote(message)}
                    >
                      <ReplyIcon />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
