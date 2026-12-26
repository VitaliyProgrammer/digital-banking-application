import type { UseMutationResult } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useRequestErrorText } from '@/shared/lib/forms';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { CrossIcon, SendIcon } from '@/shared/ui/icons';
import type { Reply, TicketDetails, TicketMessage } from '../api/supportApi';
import { MESSAGE_MAX } from '../model/ticketSchema';
import { MessageQuote } from './MessageQuote';
import styles from './ReplyForm.module.css';
import { useAuthorOf, type Viewer } from './useAuthorOf';

interface ReplyFormProps {
  ticketId: string;
  reply: UseMutationResult<TicketDetails, Error, Reply>;
  viewer: Viewer;
  /** The message being answered. */
  quoted: TicketMessage | null;
  onQuoteEnd: () => void;
  note: string;
}

/** Enter sends, Shift + Enter starts a new line. A message that was not sent stays in the field. */
export function ReplyForm({ ticketId, reply, viewer, quoted, onQuoteEnd, note }: ReplyFormProps) {
  const { t } = useTranslation();
  const requestErrorText = useRequestErrorText();
  const [text, setText] = useState('');
  const message = text.trim();
  const authorOf = useAuthorOf(viewer, ticketId);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Chosen what to answer: the next thing is to write.
  useEffect(() => {
    if (quoted) {
      inputRef.current?.focus();
    }
  }, [quoted]);

  const send = () => {
    if (message && !reply.isPending) {
      reply.mutate(
        { message, replyToId: quoted?.id ?? null },
        {
          onSuccess: () => {
            setText('');
            onQuoteEnd();
          },
        },
      );
    }
  };
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
    if (event.key === 'Escape') {
      onQuoteEnd();
    }
  };

  return (
    <form className={styles.form} onSubmit={onSubmit}>
      {reply.isError && <FormAlert tone="error">{requestErrorText(reply.error)}</FormAlert>}
      {quoted && (
        <div className={styles.quoted}>
          <MessageQuote author={authorOf(quoted)} text={quoted.body} />
          <button
            type="button"
            className={styles.cancel}
            aria-label={t('support.reply.cancelQuote')}
            onClick={onQuoteEnd}
          >
            <CrossIcon />
          </button>
        </div>
      )}
      <div className={styles.line}>
        <textarea
          ref={inputRef}
          className={styles.input}
          rows={1}
          maxLength={MESSAGE_MAX}
          aria-label={t('support.reply.label')}
          placeholder={t('support.reply.placeholder')}
          enterKeyHint="send"
          value={text}
          readOnly={reply.isPending}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <Button type="submit" loading={reply.isPending} disabled={!message}>
          {!reply.isPending && <SendIcon />}
          {t('support.reply.send')}
        </Button>
      </div>
      <p className={styles.note}>{note}</p>
    </form>
  );
}
