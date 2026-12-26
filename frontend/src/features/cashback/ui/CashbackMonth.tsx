import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { formatDayMonth, monthName, nextMonth } from '@/shared/lib/kyivTime';
import { formatMoney } from '@/shared/lib/money';
import { AnimatedMoney } from '@/shared/ui/AnimatedMoney/AnimatedMoney';
import { ChevronIcon } from '@/shared/ui/icons';
import { Panel } from '@/shared/ui/Panel/Panel';
import type { Cashback } from '../api/cashbackApi';
import type { Month } from '../model/months';
import styles from './CashbackMonth.module.css';
import { CashbackProgress } from './CashbackProgress';

interface CashbackMonthProps {
  cashback: Cashback;
  month: Month;
  isCurrent: boolean;
  /** Undefined at either end of the year that can be looked through. */
  onEarlier: (() => void) | undefined;
  onLater: (() => void) | undefined;
}

/** What one month earned, how much of the limit it is and when the money comes. */
export function CashbackMonth({ cashback, month, isCurrent, onEarlier, onLater }: CashbackMonthProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const name = monthName(month.month, language);
  const title = `${name.charAt(0).toUpperCase()}${name.slice(1)} ${month.year}`;
  const payout = formatDayMonth(nextMonth(month), language);

  const payoutText = () => {
    if (cashback.paidOut) {
      return t('cashback.paid', { date: payout });
    }
    if (isCurrent) {
      return t('cashback.payout', { date: payout });
    }
    return cashback.earned > 0 ? t('cashback.waiting') : t('cashback.nothing');
  };

  return (
    <Panel className={styles.panel}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.step}
          aria-label={t('cashback.earlier')}
          disabled={!onEarlier}
          onClick={onEarlier}
        >
          <ChevronIcon className={styles.left} />
        </button>
        <h2 className={styles.title} aria-live="polite">
          {title}
        </h2>
        <button
          type="button"
          className={styles.step}
          aria-label={t('cashback.later')}
          disabled={!onLater}
          onClick={onLater}
        >
          <ChevronIcon className={styles.right} />
        </button>
        <span className={cn(styles.payout, cashback.paidOut && styles.paid)}>{payoutText()}</span>
      </div>

      <p className={styles.amount}>
        <AnimatedMoney name={`cashback-${cashback.period}`} amount={cashback.earned} currency="UAH" />{' '}
        <span className={styles.ofCap}>
          {t('home.cashback.ofCap', {
            cap: formatMoney(cashback.monthlyCap, 'UAH', language, { wholeIfRound: true }),
          })}
        </span>
      </p>
      <CashbackProgress cashback={cashback} />

      {isCurrent && (
        <p className={styles.remaining}>
          {cashback.remaining > 0
            ? t('cashback.remaining', { amount: formatMoney(cashback.remaining, 'UAH', language) })
            : t('cashback.capReached')}
        </p>
      )}
    </Panel>
  );
}
