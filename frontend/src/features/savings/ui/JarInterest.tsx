import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatDayMonth, kyivDayOf } from '@/shared/lib/kyivTime';
import { formatNumber, formatSignedMoney } from '@/shared/lib/money';
import { usePayoutDate } from '@/shared/lib/usePayoutDate';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import type { SavingsJar } from '../api/savingsApi';
import styles from './JarPanels.module.css';

/** What the jar earns and when the money arrives. */
export function JarInterest({ jar }: { jar: SavingsJar }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const { payout } = usePayoutDate();
  const opened = kyivDayOf(new Date(jar.createdAt));

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('savings.interest.title')}</PanelTitle>
      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt>{t('savings.interest.rate')}</dt>
          <dd>{t('savings.rate', { rate: formatNumber(jar.annualRate, language) })}</dd>
        </div>
        <div className={styles.fact}>
          <dt>{t('savings.interest.accrued')}</dt>
          <dd className={styles.earned}>{formatSignedMoney(jar.accruedInterest, jar.currency, language)}</dd>
        </div>
        <div className={styles.fact}>
          <dt>{t('savings.interest.payout')}</dt>
          <dd>{payout}</dd>
        </div>
        <div className={styles.fact}>
          <dt>{t('savings.interest.opened')}</dt>
          <dd>{`${formatDayMonth(opened, language)} ${opened.year}`}</dd>
        </div>
      </dl>
      <p className={styles.note}>{t('savings.interest.note')}</p>
    </Panel>
  );
}
