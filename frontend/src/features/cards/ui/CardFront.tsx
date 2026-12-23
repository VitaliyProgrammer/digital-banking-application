import { cn } from '@/shared/lib/cn';
import type { Currency } from '@/shared/lib/money';
import { Logo } from '@/shared/ui/Logo/Logo';
import type { Card } from '../api/cardsApi';
import styles from './BankCard.module.css';

interface CardFrontProps {
  type: Card['type'];
  currency: Currency;
  /** As printed: "•••• •••• •••• 2048". */
  number: string;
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

      <span className={styles.chip} aria-hidden="true" />

      <span className={styles.number}>{number}</span>

      <span className={styles.bottomRow}>
        <span className={styles.holder}>{holderName}</span>
        <span className={styles.network}>VISA</span>
      </span>
    </>
  );
}
