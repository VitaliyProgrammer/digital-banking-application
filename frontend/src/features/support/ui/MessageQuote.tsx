import styles from './MessageQuote.module.css';

/** The beginning of the message being answered. */
export function MessageQuote({ author, text }: { author: string; text: string }) {
  return (
    <span className={styles.quote}>
      <span className={styles.author}>{author}</span>
      <span className={styles.text}>{text}</span>
    </span>
  );
}
