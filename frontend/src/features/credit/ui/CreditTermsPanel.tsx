import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatMoney, formatNumber } from '@/shared/lib/money';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import { CREDIT_TERMS } from '../model/creditTerms';
import styles from './CreditPanels.module.css';

/** The price of the credit, in view before the application and after it. */
export function CreditTermsPanel() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const whole = (amount: number) => formatMoney(amount, 'UAH', language, { wholeIfRound: true });

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('credit.terms.title')}</PanelTitle>
      <dl className={styles.terms}>
        <div>
          <dt>{t('credit.terms.grace')}</dt>
          <dd>{t('credit.terms.graceValue', { days: CREDIT_TERMS.graceDays })}</dd>
        </div>
        <div>
          <dt>{t('credit.terms.rate')}</dt>
          <dd>{t('credit.terms.rateValue', { rate: formatNumber(CREDIT_TERMS.monthlyRate, language) })}</dd>
        </div>
        <div>
          <dt>{t('credit.terms.minimum')}</dt>
          <dd>
            {t('credit.terms.minimumValue', {
              percent: CREDIT_TERMS.minimumPercent,
              floor: whole(CREDIT_TERMS.minimumFloor),
            })}
          </dd>
        </div>
        <div>
          <dt>{t('credit.terms.lateFee')}</dt>
          <dd>{whole(CREDIT_TERMS.lateFee)}</dd>
        </div>
      </dl>
      <p className={styles.note}>{t('credit.terms.note')}</p>
    </Panel>
  );
}
