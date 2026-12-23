import type { ReactNode } from 'react';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatNumber } from '@/shared/lib/money';
import styles from './QuickAmounts.module.css';

interface QuickAmountsProps {
  'aria-label': string;
  amounts: readonly number[];
  onPick: (amount: number) => void;
  /** One more button at the end that puts in the whole balance. */
  all?: { label: ReactNode; amount: number };
}

/** Buttons that fill in the amount field. */
export function QuickAmounts({ 'aria-label': ariaLabel, amounts, onPick, all }: QuickAmountsProps) {
  const language = currentLanguage();

  return (
    <div className={styles.quick} role="group" aria-label={ariaLabel}>
      {amounts.map((amount) => (
        <button key={amount} type="button" className={styles.chip} onClick={() => onPick(amount)}>
          {formatNumber(amount, language)}
        </button>
      ))}
      {all && (
        <button type="button" className={styles.chip} onClick={() => onPick(all.amount)}>
          {all.label}
        </button>
      )}
    </div>
  );
}
