import type { UseMutationResult } from '@tanstack/react-query';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useRequestErrorText } from '@/shared/lib/forms';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { SendIcon } from '@/shared/ui/icons';
import type { TicketDetails } from '../api/supportApi';
import { MESSAGE_MAX } from '../model/ticketSchema';
import styles from './ReplyForm.module.css';

interface ReplyFormProps {
  reply: UseMutationResult<TicketDetails, Error, string>;
  note: string;
}

/** Enter sends, Shift + Enter starts a new line. A message that was not sent stays in the field. */
export function ReplyForm({ reply, note }: ReplyFormProps) {
  const { t } = useTranslation();
  const requestErrorText = useRequestErrorText();
  const [text, setText] = useState('');
  const message = text.trim();

  const send = () => {
    if (message && !reply.isPending) {
      reply.mutate(message, { onSuccess: () => setText('') });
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
  };

  return (
    <form className={styles.form} onSubmit={onSubmit}>
      {reply.isError && <FormAlert tone="error">{requestErrorText(reply.error)}</FormAlert>}
      <div className={styles.line}>
        <textarea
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
