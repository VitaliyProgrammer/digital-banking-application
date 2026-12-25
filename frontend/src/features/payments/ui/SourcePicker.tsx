import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { Card } from '@/features/cards/api/cardsApi';
import { printedNumber } from '@/features/cards/model/cardNumber';
import { CardPicture } from '@/features/cards/ui/CardPicture';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { formatMoney, type Currency } from '@/shared/lib/money';
import { Carousel } from '@/shared/ui/Carousel/Carousel';
import { Iban } from '@/shared/ui/Iban/Iban';
import styles from './SourcePicker.module.css';

/** An account or a card the money can leave from, as the client recognises it. */
export interface TransferSource {
  id: string;
  /** The account behind it: the same as the id, unless the source is a card. */
  accountId: string;
  /** The card, or the card of the account: it is drawn as it looks. */
  card?: Card;
  /** "Гривневий рахунок", "Універсальна картка". */
  name: string;
  /** "UA21 … 6001", "•• 2048". */
  number: string;
  currency: Currency;
  balance: number;
  /** What may be spent: the balance, plus the credit limit for a card payment. */
  spendable: number;
}

interface SourcePickerProps {
  /** The radio group's name: needed when a form has two pickers. */
  name?: string;
  /** "Звідки" when there is nothing more exact to say. */
  legend?: string;
  sources: TransferSource[];
  value: string;
  /** The cards are as wide as in a row of so many: for a second picker of a form, the number in the first one. */
  sizedFor?: number;
  onChange: (sourceId: string) => void;
}

export function SourcePicker({
  name = 'source',
  legend,
  sources,
  value,
  sizedFor = 1,
  onChange,
}: SourcePickerProps) {
  const { t } = useTranslation();
  const language = currentLanguage();

  const title = legend ?? t('transfers.from');

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{title}</legend>
      <div className={styles.row} style={{ '--carousel-fill': sizedFor } as CSSProperties}>
        <Carousel aria-label={title} current={sources.findIndex(({ id }) => id === value)}>
          {sources.map((source) => (
            <li key={source.id}>
              <label
                className={cn(
                  source.card ? styles.card : styles.option,
                  source.id === value && styles.chosen,
                )}
              >
                <input
                  type="radio"
                  name={name}
                  className={styles.radio}
                  checked={source.id === value}
                  onChange={() => onChange(source.id)}
                />
                {source.card && (
                  <CardPicture
                    type={source.card.type}
                    currency={source.currency}
                    number={printedNumber(source.card.maskedNumber)}
                    listed
                    chosen={source.id === value}
                  />
                )}
                <span className={styles.name}>{source.name}</span>
                <span className={styles.number}>
                  <Iban>{source.number}</Iban>
                </span>
                <span className={styles.balance}>
                  {formatMoney(source.balance, source.currency, language)}
                </span>
              </label>
            </li>
          ))}
        </Carousel>
      </div>
    </fieldset>
  );
}
