import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { useRequestErrorText } from '@/shared/lib/forms';
import { formatMoney, formatNumber } from '@/shared/lib/money';
import { AnimatedMoney } from '@/shared/ui/AnimatedMoney/AnimatedMoney';
import { Checkbox } from '@/shared/ui/Checkbox/Checkbox';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import type { Business } from '../api/businessApi';
import { useTaxAutoPay } from '../model/queries';
import { taxPeriodName } from '../model/taxPeriod';
import styles from './BusinessPanels.module.css';

/** What is put aside for the tax, the quarter so far, and whether the bank pays by itself. */
export function TaxJar({ business }: { business: Business }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const requestErrorText = useRequestErrorText();
  const autoPay = useTaxAutoPay();
  const money = (amount: number) => formatMoney(amount, 'UAH', language);
  const sharesIncome = business.taxGroup === 'GROUP_3';

  return (
    <Panel className={styles.panel}>
      <div>
        <PanelTitle>{t('business.jar.title')}</PanelTitle>
        <p className={styles.amount}>
          <AnimatedMoney name="tax-reserve" amount={business.taxReserve} currency="UAH" />
        </p>
        <p className={styles.note}>
          {sharesIncome
            ? t('business.jar.share', { rate: formatNumber(business.taxRatePercent, language) })
            : t('business.jar.fixed', { amount: money(business.monthlyTax) })}
        </p>
      </div>

      <dl className={styles.quarter}>
        <div>
          <dt>{t('business.jar.income', { quarter: taxPeriodName(business.quarter, language) })}</dt>
          <dd>{money(business.quarterIncome)}</dd>
        </div>
        <div>
          <dt>{t('business.jar.tax')}</dt>
          <dd>{money(business.quarterTax)}</dd>
        </div>
      </dl>

      <div>
        <Checkbox
          label={t('business.jar.autoPay')}
          checked={autoPay.isPending ? autoPay.variables : business.autoPayTax}
          disabled={autoPay.isPending}
          onChange={(event) => autoPay.mutate(event.target.checked)}
        />
        <p className={styles.autoPayNote}>{t('business.jar.autoPayNote')}</p>
      </div>
      {autoPay.isError && <FormAlert tone="error">{requestErrorText(autoPay.error)}</FormAlert>}
    </Panel>
  );
}
