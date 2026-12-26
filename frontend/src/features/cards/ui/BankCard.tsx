import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import type { Currency } from '@/shared/lib/money';
import { PadlockIcon } from '@/shared/ui/icons';
import { cardsApi, type Card } from '../api/cardsApi';
import { printedNumber } from '../model/cardNumber';
import { CARD_DETAILS_VISIBLE_MS, useCardDetails } from '../model/queries';
import styles from './BankCard.module.css';
import { CardFront } from './CardFront';
import { CardNumberButton } from './CardNumberButton';

interface BankCardProps {
  card: Card;
  currency: Currency;
  /** The name as embossed: Latin capitals. */
  holderName: string;
}

/** "4999993177452048" → "4999 9931 7745 2048". */
function groupedNumber(number: string): string {
  return number.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/**
 * The client's card, as approved in the mockup. A click turns it over: only then are the full number and CVV
 * asked from the bank, and a minute later the card turns back and forgets them. A click on the number copies it instead.
 */
export function BankCard({ card, currency, holderName }: BankCardProps) {
  const { t } = useTranslation();
  const [flipped, setFlipped] = useState(false);
  const details = useCardDetails(card.id, flipped);

  useEffect(() => {
    if (!flipped) {
      return;
    }
    const timer = setTimeout(() => setFlipped(false), CARD_DETAILS_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [flipped]);

  const masked = printedNumber(card.maskedNumber);
  // The bank does not give out the number of a closed card. On the back the front one is out of reach of the keyboard.
  const canCopy = card.status !== 'CLOSED' && !flipped;

  return (
    <div data-card-type={card.type} className={cn(styles.card, card.status !== 'ACTIVE' && styles.inactive)}>
      {/* Under the picture and not around it: a button cannot hold another button, the number. */}
      <button
        type="button"
        className={styles.turn}
        aria-label={flipped ? t('cards.hideDetails') : t('cards.showDetails')}
        aria-pressed={flipped}
        onClick={() => setFlipped((current) => !current)}
      />
      <span className={cn(styles.inner, flipped && styles.flipped)}>
        <span className={cn(styles.face, styles.front)} aria-hidden={flipped}>
          <CardFront
            type={card.type}
            currency={currency}
            number={
              canCopy ? (
                <CardNumberButton
                  className={styles.printed}
                  hintAt="right"
                  getNumber={async () => (await cardsApi.details(card.id)).number}
                >
                  {masked}
                </CardNumberButton>
              ) : (
                masked
              )
            }
            holderName={holderName}
          />
        </span>

        {(card.status === 'BLOCKED' || card.status === 'PIN_LOCKED') && (
          <span className={cn(styles.face, styles.lock)} aria-hidden="true">
            <span className={styles.lockBadge}>
              <PadlockIcon />
            </span>
          </span>
        )}

        <span className={cn(styles.face, styles.back)} aria-hidden={!flipped}>
          <span className={styles.stripe} />
          {flipped && details.data && (
            <span className={styles.details}>
              <span className={styles.signatureRow}>
                <span className={styles.signature} />
                <span className={styles.cvv}>CVV {details.data.cvv}</span>
              </span>
              <CardNumberButton
                className={styles.fullNumber}
                hintAt="left"
                getNumber={() => Promise.resolve(details.data.number)}
              >
                {groupedNumber(details.data.number)}
              </CardNumberButton>
              <span className={styles.detailsFooter}>
                <span className={styles.muted}>{t('cards.hideSoon')}</span>
                <span>
                  <span className={cn(styles.muted, styles.validThru)}>{t('cards.validThru')}</span>{' '}
                  <strong className={styles.expiry}>{details.data.expiry}</strong>
                </span>
              </span>
            </span>
          )}
          {flipped && details.isError && (
            <span className={styles.detailsError}>{t('cards.detailsFailed')}</span>
          )}
        </span>
      </span>
    </div>
  );
}
