import type { ReactNode } from 'react';
import styles from './ConversationNote.module.css';

interface ConversationNoteProps {
  /** Good news, in green before the rest of the text. */
  success?: string;
  children?: ReactNode;
  action?: ReactNode;
}

/** What is going on with the ticket, in words, and what can be done about it. */
export function ConversationNote({ success, children, action }: ConversationNoteProps) {
  return (
    <div className={styles.box}>
      <p className={styles.text}>
        {success && <strong className={styles.success}>{success}</strong>} {children}
      </p>
      {action}
    </div>
  );
}
