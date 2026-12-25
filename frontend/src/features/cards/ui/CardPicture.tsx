import { useCurrentUser } from '@/features/auth/model/AuthContext';
import { cn } from '@/shared/lib/cn';
import type { Currency } from '@/shared/lib/money';
import { cardholderName } from '@/shared/lib/transliterate';
import { GlassCheck } from '@/shared/ui/GlassCheck/GlassCheck';
import type { Card } from '../api/cardsApi';
import { CardFront } from './CardFront';
import styles from './CardPicture.module.css';

interface CardPictureProps {
  type: Card['type'];
  currency: Currency;
  /** As printed: "•••• •••• •••• 2048". */
  number: string;
  /** One of several small cards: its text is a little larger, to be read. */
  listed?: boolean;
  /** Chosen in a list: ringed and marked. */
  chosen?: boolean;
  /** A card that cannot pay loses its colour. */
  inactive?: boolean;
}

/**
 * The front of the client's card, as wide as the place it is given. Only a picture: the text next to it says the same
 * in words.
 */
export function CardPicture({ type, currency, number, listed, chosen, inactive }: CardPictureProps) {
  const { firstName, lastName } = useCurrentUser();

  return (
    <span className={cn(styles.frame, chosen && styles.chosen)} aria-hidden="true">
      <span
        className={cn(styles.card, listed && styles.listed, inactive && styles.inactive)}
        data-card-type={type}
      >
        <CardFront
          type={type}
          currency={currency}
          number={number}
          holderName={cardholderName(firstName, lastName)}
        />
      </span>
      {chosen && (
        <span className={styles.mark}>
          <GlassCheck />
        </span>
      )}
    </span>
  );
}
