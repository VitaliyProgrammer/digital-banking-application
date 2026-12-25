import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatShortDateTime } from '@/shared/lib/kyivTime';
import { formatMoney, formatNumber, formatSignedMoney } from '@/shared/lib/money';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import type { CashbackItem } from '../api/cashbackApi';
import { CATEGORY_PILLS } from '../model/categoryColors';
import styles from './CashbackItems.module.css';

/** What the cashback of the month was given for, newest first. */
export function CashbackItems({ items }: { items: CashbackItem[] }) {
  const { t } = useTranslation();
  const language = currentLanguage();

  return (
    <Panel className={styles.panel}>
      <PanelTitle className={styles.title}>{t('cashback.items.title')}</PanelTitle>

      {items.length === 0 ? (
        <div className={styles.message}>
          <PanelMessage>{t('cashback.items.empty')}</PanelMessage>
          <Link className={styles.link} to="/payments">
            {t('cashback.items.toPayments')}
          </Link>
        </div>
      ) : (
        <ul className={styles.list}>
          {items.toReversed().map((item) => (
            <li key={item.paymentId} className={styles.row}>
              <span className={styles.badge} style={CATEGORY_PILLS[item.category]} aria-hidden="true">
                %
              </span>
              <span className={styles.text}>
                <span className={styles.name}>{t(`payments.categories.${item.category}`)}</span>
                <span className={styles.meta}>
                  {t('cashback.items.from', {
                    rate: formatNumber(item.rate, language),
                    amount: formatMoney(item.paymentAmount, 'UAH', language),
                  })}{' '}
                  <span className={styles.when}>
                    · {formatShortDateTime(new Date(item.earnedAt), language)}
                  </span>
                </span>
              </span>
              <span className={styles.amount}>{formatSignedMoney(item.amount, 'UAH', language)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
