import { useTranslation } from 'react-i18next';
import type { Card } from '@/features/cards/api/cardsApi';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { formatMoney, type Currency } from '@/shared/lib/money';
import { Iban } from '@/shared/ui/Iban/Iban';
import { GlassCheck } from '@/shared/ui/GlassCheck/GlassCheck';
import styles from './SourcePicker.module.css';

/** An account or a card the money can leave from, as the client recognises it. */
export interface TransferSource {
  id: string;
  /** The account behind it: the same as the id, unless the source is a card. */
  accountId: string;
  /** Only for a card: it is drawn in the colours of its type. */
  cardType?: Card['type'];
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
  onChange: (sourceId: string) => void;
}

export function SourcePicker({ name = 'source', legend, sources, value, onChange }: SourcePickerProps) {
  const { t } = useTranslation();
  const language = currentLanguage();

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend ?? t('transfers.from')}</legend>
      <div className={styles.options}>
        {sources.map((source) => (
          <label
            key={source.id}
            data-card-type={source.cardType}
            className={cn(
              source.cardType ? styles.card : styles.option,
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
            {source.cardType && source.id === value && <GlassCheck />}
            <span className={styles.name}>{source.name}</span>
            <span className={styles.number}>
              <Iban>{source.number}</Iban>
            </span>
            <span className={styles.balance}>{formatMoney(source.balance, source.currency, language)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
