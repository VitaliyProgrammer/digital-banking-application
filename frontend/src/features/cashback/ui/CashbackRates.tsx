import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatNumber } from '@/shared/lib/money';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { Cashback, ProviderCategory } from '../api/cashbackApi';
import { CATEGORY_PILLS } from '../model/categoryColors';
import styles from './CashbackRates.module.css';

/** The bank's percents, the most generous first, and a way to use them. */
export function CashbackRates({ rates }: { rates: Cashback['rates'] }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const byRate = (Object.entries(rates) as [ProviderCategory, number][]).sort(([, a], [, b]) => b - a);

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('cashback.rates.title')}</PanelTitle>
      <dl className={styles.rates}>
        {byRate.map(([category, rate]) => (
          <div key={category} className={styles.rate}>
            <dt>{t(`payments.categories.${category}`)}</dt>
            <dd>
              <Pill size="large" colors={CATEGORY_PILLS[category]}>
                {formatNumber(rate, language)}%
              </Pill>
            </dd>
          </div>
        ))}
      </dl>
      <p className={styles.note}>{t('cashback.rates.note')}</p>
      <ButtonLink to="/payments">{t('cashback.rates.pay')}</ButtonLink>
    </Panel>
  );
}
