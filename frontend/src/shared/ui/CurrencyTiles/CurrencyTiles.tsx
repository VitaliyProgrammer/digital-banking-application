import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import type { Currency } from '@/shared/lib/money';
import { AnimatedMoney } from '../AnimatedMoney/AnimatedMoney';
import { Button } from '../Button/Button';
import { Carousel } from '../Carousel/Carousel';
import { FormAlert } from '../FormAlert/FormAlert';
import styles from './CurrencyTiles.module.css';

const SIGNS: Record<Currency, string> = { UAH: '₴', USD: '$', EUR: '€' };

export interface CurrencyTile {
  id: string;
  currency: Currency;
  name: string;
  /** Undefined: nothing is opened yet, the tile offers to do it. */
  content: CurrencyTileContent | undefined;
}

export interface CurrencyTileContent {
  /** Drawn above the text; without it the tile is a plain one with the sign of its currency. */
  picture?: ReactNode;
  balance: number;
  /** The line under the balance. */
  note?: ReactNode;
  /** The line at the bottom of the tile. */
  footer: ReactNode;
}

interface CurrencyTilesProps {
  'aria-label': string;
  tiles: CurrencyTile[];
  /** The id of the chosen tile. */
  selected: string | undefined;
  onSelect: (id: string) => void;
  offer: {
    text: string;
    action: string;
    /** The currency being opened right now. */
    pending: Currency | undefined;
    error: string | undefined;
    onOpen: (currency: Currency) => void;
  };
}

/** Money in different currencies as a row of tiles: something opened to choose, or an offer to open it. */
export function CurrencyTiles({
  'aria-label': ariaLabel,
  tiles,
  selected,
  onSelect,
  offer,
}: CurrencyTilesProps) {
  const heading = ({ currency, name }: CurrencyTile) => (
    <span className={styles.heading}>
      <span className={styles.sign} aria-hidden="true">
        {SIGNS[currency]}
      </span>
      <span className={styles.name}>{name}</span>
    </span>
  );

  return (
    <div className={styles.wrapper}>
      {offer.error && <FormAlert tone="error">{offer.error}</FormAlert>}

      <Carousel aria-label={ariaLabel} current={tiles.findIndex(({ id }) => id === selected)}>
        {tiles.map((tile) => {
          const { id, currency, content } = tile;

          if (!content) {
            return (
              <li key={id} className={styles.item}>
                <div className={cn(styles.tile, styles.notOpened)}>
                  {heading(tile)}
                  <span className={styles.offer}>{offer.text}</span>
                  <Button
                    variant="soft"
                    className={styles.bottom}
                    loading={offer.pending === currency}
                    disabled={offer.pending !== undefined}
                    onClick={() => offer.onOpen(currency)}
                  >
                    {offer.action}
                  </Button>
                </div>
              </li>
            );
          }

          const chosen = id === selected;
          return (
            <li key={id} className={styles.item}>
              <button
                type="button"
                className={cn(
                  styles.choice,
                  content.picture ? styles.pictured : styles.tile,
                  chosen && styles.chosen,
                )}
                aria-pressed={chosen}
                onClick={() => onSelect(id)}
              >
                {content.picture}
                {content.picture ? <span className={styles.name}>{tile.name}</span> : heading(tile)}
                <span className={styles.balance}>
                  <AnimatedMoney name={id} amount={content.balance} currency={currency} />
                </span>
                {content.note && <span className={styles.note}>{content.note}</span>}
                <span className={cn(styles.bottom, styles.footer)}>{content.footer}</span>
              </button>
            </li>
          );
        })}
      </Carousel>
    </div>
  );
}
