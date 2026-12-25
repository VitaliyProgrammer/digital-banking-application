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

      <span className={styles.chip} aria-hidden="true">
        {/* The gaps between the contacts of a real chip: four on each side and one in the middle. */}
        <svg viewBox="0 0 50 38" className={styles.contacts}>
          <rect x="17" y="6" width="16" height="26" rx="5" />
          <path d="M0 10.5 H17 M0 19 H17 M0 27.5 H17 M33 10.5 H50 M33 19 H50 M33 27.5 H50 M25 0 V6 M25 32 V38" />
        </svg>
      </span>

      <span className={styles.number}>{number}</span>

      <span className={styles.bottomRow}>
        <span className={styles.holder}>{holderName}</span>
        <span className={styles.network}>VISA</span>
      </span>
    </>
  );
}
