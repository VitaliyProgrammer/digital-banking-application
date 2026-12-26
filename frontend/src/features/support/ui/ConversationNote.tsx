import type { ReactNode } from 'react';
import styles from './ConversationNote.module.css';

/** What is going on with the ticket, in words, and what can be done about it. */
export function ConversationNote({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={styles.box}>
      <p className={styles.text}>{children}</p>
      {action}
    </div>
  );
}
