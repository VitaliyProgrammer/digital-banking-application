import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatMoney } from '@/shared/lib/money';
import { AnimatedMoney } from '@/shared/ui/AnimatedMoney/AnimatedMoney';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import type { CreditLine } from '../api/creditLineApi';
import styles from './CreditPanels.module.css';

/** What may be spent, how much of the limit is taken, and what the limit pays for. */
export function CreditSummary({ line }: { line: CreditLine }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  // Interest may take the debt past the limit; the bar still ends at 100%.
  const percent = Math.min(100, Math.round((line.debt / line.creditLimit) * 100));
  const money = (amount: number) => formatMoney(amount, 'UAH', language);

  return (
    <Panel className={styles.panel}>
      <div>
        <PanelTitle>{t('credit.line.title')}</PanelTitle>
        <p className={styles.amount}>
          <AnimatedMoney name="credit-available" amount={line.available} currency="UAH" />
        </p>
        <div className={styles.progress} role="img" aria-label={t('credit.line.used', { percent })}>
          {percent > 0 && <div className={styles.fill} style={{ width: `${percent}%` }} />}
        </div>
        <p className={styles.used} aria-hidden="true">
          {t('credit.line.used', { percent })}
        </p>
      </div>

      <dl className={styles.tiles}>
        <div className={styles.tile}>
          <dt>{t('credit.line.limit')}</dt>
          <dd>{money(line.creditLimit)}</dd>
        </div>
        <div className={styles.tile}>
          <dt>{t('credit.line.debt')}</dt>
          <dd>
            <AnimatedMoney name="credit-debt" amount={line.debt} currency="UAH" />
          </dd>
        </div>
        <div className={styles.tile}>
          <dt>{t('credit.line.ownFunds')}</dt>
          <dd>
            <AnimatedMoney name="own-funds" amount={line.ownFunds} currency="UAH" />
          </dd>
        </div>
      </dl>

      <p className={styles.note}>{t('credit.line.note')}</p>
    </Panel>
  );
}
