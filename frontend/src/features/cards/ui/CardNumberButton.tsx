import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { compactCardNumber } from '@/shared/lib/cardNumber';
import { cn } from '@/shared/lib/cn';
import { CheckIcon, CopyIcon } from '@/shared/ui/icons';
import styles from './CardNumberButton.module.css';

const COPIED_SHOWN_MS = 2000;
const FAILED_SHOWN_MS = 5000;

type Outcome = 'copied' | 'failed' | null;

interface CardNumberButtonProps {
  /** The number as printed on this side of the card. */
  children: ReactNode;
  /** The full number: on the front it is asked from the bank only now, on the back it is already there. */
  getNumber: () => Promise<string>;
  /** Where the hint is shown, so that it covers nothing useful: above the right or the left end of the number. */
  hintAt: 'left' | 'right';
  className?: string;
}

/** The number on a card that copies itself: 16 digits without spaces, as the forms of shops expect them. */
export function CardNumberButton({ children, getNumber, hintAt, className }: CardNumberButtonProps) {
  const { t } = useTranslation();
  const [outcome, setOutcome] = useState<Outcome>(null);

  useEffect(() => {
    if (!outcome) {
      return;
    }
    const timer = window.setTimeout(
      () => setOutcome(null),
      outcome === 'copied' ? COPIED_SHOWN_MS : FAILED_SHOWN_MS,
    );
    return () => window.clearTimeout(timer);
  }, [outcome]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(compactCardNumber(await getNumber()));
      setOutcome('copied');
    } catch {
      setOutcome('failed');
    }
  };

  const messages = { copied: t('cards.numberCopied'), failed: t('cards.numberNotCopied') };

  return (
    <>
      <button
        type="button"
        className={cn(styles.number, className)}
        aria-label={t('cards.copyNumber')}
        onClick={() => void copy()}
      >
        {children}
        <span
          className={cn(styles.hint, styles[hintAt], outcome && styles.shown, outcome && styles[outcome])}
          aria-hidden="true"
        >
          {outcome === 'copied' ? <CheckIcon size={15} /> : outcome !== 'failed' && <CopyIcon />}
          {outcome ? messages[outcome] : t('cards.copyNumber')}
        </span>
      </button>
      <span className={styles.announcement} aria-live="polite">
        {outcome ? messages[outcome] : ''}
      </span>
    </>
  );
}
