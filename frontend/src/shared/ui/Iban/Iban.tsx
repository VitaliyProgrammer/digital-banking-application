import styles from './Iban.module.css';

/** An IBAN, whole, short or a half of it, with the country code in bold: **UA**24 … 5404. Other text stays as it is. */
export function Iban({ children }: { children: string }) {
  if (!children.startsWith('UA')) {
    return children;
  }
  return (
    <>
      <b className={styles.country}>UA</b>
      {children.slice(2)}
    </>
  );
}
