import type { ReactNode } from 'react';
import styles from './StatementLayout.module.css';

interface StatementLayoutProps {
  tiles: ReactNode;
  statement: ReactNode;
  /** The panels beside the statement: what can be done with the chosen account. */
  children: ReactNode;
}

/** Tiles to choose from on top; under them the statement of the chosen one and the actions on the right. */
export function StatementLayout({ tiles, statement, children }: StatementLayoutProps) {
  return (
    <div className={styles.page}>
      {tiles}
      <div className={styles.bottom}>
        <div className={styles.statement}>{statement}</div>
        <div className={styles.column}>{children}</div>
      </div>
    </div>
  );
}
