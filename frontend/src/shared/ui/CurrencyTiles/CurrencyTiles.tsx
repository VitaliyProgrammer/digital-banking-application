import type { ReactNode } from 'react';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { formatMoney, type Currency } from '@/shared/lib/money';
import { Button } from '../Button/Button';
import { FormAlert } from '../FormAlert/FormAlert';
import styles from './CurrencyTiles.module.css';

const CURRENCIES: readonly Currency[] = ['UAH', 'USD', 'EUR'];
const SIGNS: Record<Currency, string> = { UAH: '₴', USD: '$', EUR: '€' };

export interface CurrencyTile {
  balance: number;
  /** The line under the balance. */
  note?: ReactNode;
  /** The line at the bottom of the tile. */
  footer: ReactNode;
}

interface CurrencyTilesProps {
  'aria-label': string;
  names: Record<Currency, string>;
  tiles: Record<Currency, CurrencyTile | undefined>;
  selected: Currency;
  onSelect: (currency: Currency) => void;
  offer: {
    text: string;
    /** What is worth knowing before opening, e.g. the rate. */
    notes?: Record<Currency, ReactNode>;
    action: string;
    /** The currency being opened right now. */
    pending: Currency | undefined;
    error: string | undefined;
    onOpen: (currency: Currency) => void;
  };
}

/** One tile per currency: something opened to choose, or an offer to open it. */
export function CurrencyTiles({
  'aria-label': ariaLabel,
  names,
  tiles,
  selected,
  onSelect,
  offer,
}: CurrencyTilesProps) {
  const language = currentLanguage();

  const heading = (currency: Currency) => (
    <span className={styles.heading}>
      <span className={styles.sign} aria-hidden="true">
        {SIGNS[currency]}
      </span>
      <span className={styles.name}>{names[currency]}</span>
    </span>
  );

  return (
    <div className={styles.wrapper}>
      {offer.error && <FormAlert tone="error">{offer.error}</FormAlert>}

      <ul className={styles.tiles} aria-label={ariaLabel}>
        {CURRENCIES.map((currency) => {
          const tile = tiles[currency];

          if (!tile) {
            return (
              <li key={currency} className={cn(styles.tile, styles.notOpened)}>
                {heading(currency)}
                <span className={styles.offer}>{offer.text}</span>
                {offer.notes?.[currency] && <span className={styles.offerNote}>{offer.notes[currency]}</span>}
                <Button
                  variant="soft"
                  className={styles.bottom}
                  loading={offer.pending === currency}
                  disabled={offer.pending !== undefined}
                  onClick={() => offer.onOpen(currency)}
                >
                  {offer.action}
                </Button>
              </li>
            );
          }

          const chosen = currency === selected;
          return (
            <li key={currency} className={styles.item}>
              <button
                type="button"
                className={cn(styles.tile, styles.choice, chosen && styles.chosen)}
                aria-pressed={chosen}
                onClick={() => onSelect(currency)}
              >
                {heading(currency)}
                <span className={styles.balance}>{formatMoney(tile.balance, currency, language)}</span>
                {tile.note && <span className={styles.note}>{tile.note}</span>}
                <span className={cn(styles.bottom, styles.footer)}>{tile.footer}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
