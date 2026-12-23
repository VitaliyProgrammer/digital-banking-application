import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatMoney, formatNumber } from '@/shared/lib/money';
import { usePayoutDate } from '@/shared/lib/usePayoutDate';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { Pill } from '@/shared/ui/Pill/Pill';
import { useCurrentCashback } from '../model/queries';
import styles from './CashbackPanel.module.css';

const CASHBACK_PILLS = [
  {
    key: 'MOBILE',
    categories: ['MOBILE'],
    colors: { background: 'var(--pill-mobile)', color: 'var(--pill-mobile-text)' },
  },
  {
    key: 'INTERNET',
    categories: ['INTERNET'],
    colors: { background: 'var(--pill-internet)', color: 'var(--pill-internet-text)' },
  },
  {
    key: 'UTILITIES',
    categories: ['ELECTRICITY', 'WATER', 'GAS', 'HEATING'],
    colors: { background: 'var(--pill-utilities)', color: 'var(--pill-utilities-text)' },
  },
] as const;

export function CashbackPanel() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const cashback = useCurrentCashback();
  const { month, payout } = usePayoutDate();

  if (cashback.isError) {
    return (
      <Panel className={styles.panel}>
        <PanelMessage>{t('home.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  const data = cashback.data;
  const percent =
    data && data.monthlyCap > 0 ? Math.min(100, Math.round((data.earned / data.monthlyCap) * 100)) : 0;

  return (
    <Panel className={styles.panel}>
      <div className={styles.titleRow}>
        <PanelTitle>{t('home.cashback.title', { month })}</PanelTitle>
        <span className={styles.payout}>
          {data?.paidOut ? t('home.cashback.paid') : t('home.cashback.payout', { date: payout })}
        </span>
      </div>

      {data && (
        <>
          <p className={styles.bigAmount}>
            {formatMoney(data.earned, 'UAH', language)}{' '}
            <span className={styles.ofCap}>
              {t('home.cashback.ofCap', {
                cap: formatMoney(data.monthlyCap, 'UAH', language, { wholeIfRound: true }),
              })}
            </span>
          </p>
          <div className={styles.progress} role="img" aria-label={t('home.cashback.progress', { percent })}>
            <div className={styles.progressFill} style={{ width: `${percent}%` }} />
          </div>
          <div className={styles.pills}>
            {CASHBACK_PILLS.map(({ key, categories, colors }) => {
              const rate = categories
                .map((category) => data.rates[category])
                .find((value) => value !== undefined);
              return (
                rate !== undefined && (
                  <Pill key={key} size="large" colors={colors}>
                    {t(`home.cashback.rates.${key}`, { rate: formatNumber(rate, language) })}
                  </Pill>
                )
              );
            })}
          </div>
        </>
      )}
    </Panel>
  );
}
