import { useEffect, useRef, useState } from 'react';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatAmount, formatMoney, type Currency } from '@/shared/lib/money';
import { prefersReducedMotion } from '@/shared/lib/prefersReducedMotion';
import styles from './AnimatedMoney.module.css';
import { countedAmount } from './countedAmount';
import { lastShownAmount, rememberShownAmount } from './shownAmounts';

const DURATION_MS = 600;

interface AnimatedMoneyProps {
  /** Whose money it is, the same on every screen: the id of an account or a jar, "tax-reserve". */
  name: string;
  amount: number;
  /** Without it only the number is shown. */
  currency?: Currency;
}

/**
 * Money the client owns. When it differs from what they saw the last time, it quickly counts up or down to the new
 * amount. Not for receipts, fees and history: those never change.
 */
export function AnimatedMoney(props: AnimatedMoneyProps) {
  // Another account is another amount and not a change of this one.
  return <CountedMoney key={props.name} {...props} />;
}

function CountedMoney({ name, amount, currency }: AnimatedMoneyProps) {
  const [shown, setShown] = useState(() => lastShownAmount(name) ?? amount);
  // The same as the state, for the effect: a change in the middle goes on from the number on the screen.
  const onScreen = useRef(shown);

  useEffect(() => {
    rememberShownAmount(name, amount);

    const from = onScreen.current;
    if (from === amount) {
      return;
    }

    const duration = prefersReducedMotion() ? 0 : DURATION_MS;
    let startedAt: number | undefined;
    let frame = requestAnimationFrame(function count(now) {
      startedAt ??= now;
      const progress = duration === 0 ? 1 : (now - startedAt) / duration;
      onScreen.current = countedAmount(from, amount, progress);
      setShown(onScreen.current);
      if (progress < 1) {
        frame = requestAnimationFrame(count);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [name, amount]);

  const language = currentLanguage();
  return (
    <span className={styles.amount}>
      {currency ? formatMoney(shown, currency, language) : formatAmount(shown, language)}
    </span>
  );
}
