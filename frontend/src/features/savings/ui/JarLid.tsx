import type { CSSProperties } from 'react';
import styles from './JarLid.module.css';

interface JarLidProps {
  /** Milliseconds from the start of the opening to the start of the closing; 0: the lid stays closed. */
  openFor: number;
}

/** The glass lid of a swing-top jar: it turns on a wire hinge at the right, a wire clasp at the left holds it shut. */
export function JarLid({ openFor }: JarLidProps) {
  const closing = { '--closes-at': `${openFor}ms` } as CSSProperties;
  const moves = openFor > 0;

  return (
    <g style={closing}>
      <g className={moves ? styles.lid : undefined}>
        <path
          d="M53 27 Q53 14 72 11 Q100 6 128 11 Q147 14 147 27 A47 7 0 0 1 53 27 Z"
          className={styles.glass}
        />
        <path d="M61 19 Q66 14.5 80 12.8" className={styles.shine} />
        <path d="M52 28 A48 7.5 0 0 0 148 28" className={styles.seal} />
        <path d="M66 12.5 Q100 5 134 12.5 L149 27" className={styles.wire} />
      </g>
      <path d="M145 47 Q155 46 153.5 36 L149 27" className={styles.wire} />
      <circle cx="149" cy="27.5" r="2.6" className={styles.joint} />
      <g className={moves ? styles.clasp : undefined}>
        <path d="M54 46 Q43 45 45 33 Q47 17 66 12.5" className={styles.wire} />
      </g>
      <circle cx="54" cy="46" r="2.4" className={styles.joint} />
    </g>
  );
}
