import { useTranslation } from 'react-i18next';
import type { Cashback } from '../api/cashbackApi';
import styles from './CashbackProgress.module.css';

/** How much of the monthly limit is already earned. */
export function CashbackProgress({ cashback }: { cashback: Pick<Cashback, 'earned' | 'monthlyCap'> }) {
  const { t } = useTranslation();
  const { earned, monthlyCap } = cashback;
  const percent = monthlyCap > 0 ? Math.min(100, Math.round((earned / monthlyCap) * 100)) : 0;

  return (
    <div className={styles.progress} role="img" aria-label={t('home.cashback.progress', { percent })}>
      {percent > 0 && <div className={styles.fill} style={{ width: `${percent}%` }} />}
    </div>
  );
}
