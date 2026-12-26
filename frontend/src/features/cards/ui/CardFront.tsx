import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import type { Currency } from '@/shared/lib/money';
import { Logo } from '@/shared/ui/Logo/Logo';
import type { Card } from '../api/cardsApi';
import styles from './BankCard.module.css';

/**
 * The gold chip: four contacts on each side and one in the middle. The gaps between them are borders and not a drawing:
 * a browser puts borders on whole pixels, so all of them are equally sharp on a card of any size.
 */
function CardChip() {
  const side = (
    <span className={styles.contacts}>
      <span />
      <span />
      <span />
      <span />
    </span>
  );

  return (
    <span className={styles.chip} aria-hidden="true">
      {side}
      <span className={styles.middle}>
        <span className={styles.gap} />
        <span className={styles.pad} />
        <span className={styles.gap} />
      </span>
      {side}
    </span>
  );
}

interface CardFrontProps {
  type: Card['type'];
  currency: Currency;
  /** As printed: "•••• •••• •••• 2048", or a button with it. */
  number: ReactNode;
  /** The name as embossed: Latin capitals. */
  holderName: string;
}

/** What is printed on the front of a card. Its colours come from `data-card-type` on an element around it. */
export function CardFront({ type, currency, number, holderName }: CardFrontProps) {
  return (
    <>
      <span className={styles.glow} aria-hidden="true" />

      <span className={styles.topRow}>
        <Logo variant="card" />
        <span className={cn(styles.product, 'text-trim')}>
          {type} · {currency}
        </span>
      </span>

      <CardChip />

      <span className={styles.number}>{number}</span>

      <span className={styles.bottomRow}>
        <span className={styles.holder}>{holderName}</span>
        <span className={styles.network}>VISA</span>
      </span>
    </>
  );
}
