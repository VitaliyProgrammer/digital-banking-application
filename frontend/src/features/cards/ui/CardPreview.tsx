import { useCurrentUser } from '@/features/auth/model/AuthContext';
import type { Currency } from '@/shared/lib/money';
import { cardholderName } from '@/shared/lib/transliterate';
import type { IssuableCardType } from '../api/cardsApi';
import { CardFront } from './CardFront';
import styles from './CardPreview.module.css';

const NO_NUMBER_YET = '•••• •••• •••• ••••';

interface CardPreviewProps {
  type: IssuableCardType;
  currency: Currency;
}

/** The card the client is about to issue, in its own colours. Only a picture: the form beside it says it in words. */
export function CardPreview({ type, currency }: CardPreviewProps) {
  const { firstName, lastName } = useCurrentUser();

  return (
    <div className={styles.frame} aria-hidden="true">
      <div className={styles.card} data-card-type={type}>
        <CardFront
          type={type}
          currency={currency}
          number={NO_NUMBER_YET}
          holderName={cardholderName(firstName, lastName)}
        />
      </div>
    </div>
  );
}
