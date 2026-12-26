import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { groupByKyivDay } from '@/shared/lib/kyivDays';
import { formatTime } from '@/shared/lib/kyivTime';
import { useDayTitle } from '@/shared/lib/useDayTitle';
import type { TicketMessage } from '../api/supportApi';
import styles from './MessageList.module.css';

interface MessageListProps {
  messages: TicketMessage[];
  /** Who is looking: their own messages are on the right. */
  viewer: 'client' | 'staff';
}

/** A conversation by Kyiv days, scrolled to its newest message. */
export function MessageList({ messages, viewer }: MessageListProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const dayTitle = useDayTitle();
  const listRef = useRef<HTMLDivElement>(null);

  // The list is laid out from the bottom, so the newest message is at its zero.
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [messages.length]);

  const authorOf = (own: boolean) => {
    if (own) {
      return t('support.conversation.you');
    }
    return viewer === 'client' ? t('support.conversation.bank') : t('support.conversation.client');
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
              return (
                <div key={message.id} className={cn(styles.message, own ? styles.own : styles.other)}>
                  <span className={styles.author}>{authorOf(own)}</span>
                  <p className={styles.body}>{message.body}</p>
                  <time className={styles.time} dateTime={message.createdAt}>
                    {formatTime(new Date(message.createdAt), language)}
                  </time>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
