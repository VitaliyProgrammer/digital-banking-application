import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatDayMonth, kyivToday, monthName, parseIsoDate } from '@/shared/lib/kyivTime';
import { formatMoney, sumMoney } from '@/shared/lib/money';
import { useNow } from '@/shared/lib/useNow';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { CreditLine } from '../api/creditLineApi';
import { daysUntil } from '../model/repayment';
import styles from './CreditPanels.module.css';

/** Fewer days than this are shown as urgent. */
const URGENT_DAYS = 7;

const CALM = { background: 'var(--pill-savings)', color: 'var(--pill-savings-text)' };
const URGENT = { background: 'var(--color-danger-tint)', color: 'var(--color-danger)' };

/** Two debts with two dates: last month's, which is due first, and what is being spent now. */
export function GracePeriodPanel({ line }: { line: CreditLine }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const today = kyivToday(useNow());
  const money = (amount: number) => formatMoney(amount, 'UAH', language);

  const lastMonth = monthName(today.month === 1 ? 12 : today.month - 1, language);
  const due = line.statementInterestFreeUntil ? parseIsoDate(line.statementInterestFreeUntil) : null;
  const newDue = parseIsoDate(line.newSpendingInterestFreeUntil);
  const spentNow = Math.max(0, sumMoney([line.debt, -line.leftToRepayInterestFree]));
  const owes = line.leftToRepayInterestFree > 0 && due;

  const daysLeft = (days: number, urgent: boolean) => (
    <Pill className={styles.days} colors={urgent ? URGENT : CALM}>
      {t('credit.grace.daysLeft', { days })}
    </Pill>
  );

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('credit.grace.title')}</PanelTitle>
      <ul className={styles.periods}>
        <li className={styles.period}>
          <div className={styles.periodHead}>
            <span className={styles.name}>{t('credit.grace.statement', { month: lastMonth })}</span>
            {owes && daysLeft(daysUntil(today, owes), daysUntil(today, owes) < URGENT_DAYS)}
          </div>
          <span className={styles.sum}>{money(line.leftToRepayInterestFree)}</span>
          {owes ? (
            <span className={styles.detail}>
              {t('credit.grace.repay', { date: formatDayMonth(owes, language) })}{' '}
              {line.leftForMinimumPayment > 0 &&
                line.leftForMinimumPayment < line.leftToRepayInterestFree &&
                t('credit.grace.minimum', { amount: money(line.leftForMinimumPayment) })}
            </span>
          ) : (
            <span className={styles.detail}>
              {line.statementDebt > 0
                ? t('credit.grace.repaid')
                : t('credit.grace.nothing', { month: lastMonth })}
            </span>
          )}
        </li>
        <li className={styles.period}>
          <div className={styles.periodHead}>
            <span className={styles.name}>
              {t('credit.grace.current', { month: monthName(today.month, language) })}
            </span>
            {daysLeft(daysUntil(today, newDue), false)}
          </div>
          <span className={styles.sum}>{money(spentNow)}</span>
          <span className={styles.detail}>
            {t('credit.grace.until', { date: formatDayMonth(newDue, language) })}
          </span>
        </li>
      </ul>
    </Panel>
  );
}
