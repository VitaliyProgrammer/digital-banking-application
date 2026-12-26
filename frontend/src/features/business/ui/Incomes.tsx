import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatShortDateTime } from '@/shared/lib/kyivTime';
import { formatMoney, formatSignedMoney } from '@/shared/lib/money';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { useBusinessIncomes } from '../model/queries';
import styles from './BusinessPanels.module.css';

/** The money customers paid, each with the tax put aside from it. */
export function Incomes() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const incomes = useBusinessIncomes();

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('business.incomes.title')}</PanelTitle>
      {incomes.isError && <PanelMessage>{t('business.incomes.loadFailed')}</PanelMessage>}
      {incomes.isPending && <BrandLoader area="section" />}
      {incomes.data?.length === 0 && <PanelMessage>{t('business.incomes.empty')}</PanelMessage>}
      {incomes.data && incomes.data.length > 0 && (
        <ul className={styles.rows}>
          {incomes.data.map((income) => (
            <li key={income.paymentId} className={styles.row}>
              <span className={styles.rowText}>
                <span className={styles.rowName}>
                  {formatShortDateTime(new Date(income.createdAt), language)}
                </span>
                <span className={styles.rowDetails}>
                  {income.tax > 0
                    ? t('business.incomes.tax', { amount: formatMoney(income.tax, 'UAH', language) })
                    : t('business.incomes.noTax')}
                </span>
              </span>
              <span className={styles.income}>{formatSignedMoney(income.amount, 'UAH', language)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
