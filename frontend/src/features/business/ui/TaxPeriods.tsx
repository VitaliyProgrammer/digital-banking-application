import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { ReceiptActions } from '@/features/receipts/ui/ReceiptActions';
import { currentLanguage } from '@/shared/i18n/i18n';
import { useRequestErrorText } from '@/shared/lib/forms';
import { formatDayMonth, parseIsoDate } from '@/shared/lib/kyivTime';
import { formatMoney } from '@/shared/lib/money';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { Business, TaxPeriod, TaxPeriodStatus } from '../api/businessApi';
import { usePayTax, useTaxPeriods } from '../model/queries';
import { taxPeriodName } from '../model/taxPeriod';
import styles from './BusinessPanels.module.css';

const STATUS_COLORS: Record<TaxPeriodStatus, ComponentProps<typeof Pill>['colors']> = {
  ACCRUING: { background: 'var(--pill-mobile)', color: 'var(--pill-mobile-text)' },
  OPEN: { background: 'var(--pill-utilities)', color: 'var(--pill-utilities-text)' },
  OVERDUE: { background: 'var(--color-danger-tint)', color: 'var(--color-danger)' },
  PAID: { background: 'var(--pill-savings)', color: 'var(--pill-savings-text)' },
  NOTHING_DUE: { background: 'var(--color-segment)', color: 'var(--color-text-soft)' },
};

/** The tax period by period: how much, by when, and a button to pay it now. */
export function TaxPeriods({ business }: { business: Business }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const requestErrorText = useRequestErrorText();
  const periods = useTaxPeriods();
  const payTax = usePayTax();

  // The bank takes the whole sum from one place: the tax jar, or the account when the jar is short.
  const canPay = Math.max(business.taxReserve, business.businessBalance);

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('business.taxes.title')}</PanelTitle>

      {payTax.isError && <FormAlert tone="error">{requestErrorText(payTax.error)}</FormAlert>}
      {payTax.data && (
        <div className={styles.paid}>
          <FormAlert tone="success">
            {t('business.taxes.paid', { amount: formatMoney(payTax.data.amount, 'UAH', language) })}
          </FormAlert>
          <ReceiptActions key={payTax.data.id} paymentId={payTax.data.id} />
        </div>
      )}

      {periods.isError && <PanelMessage>{t('business.taxes.loadFailed')}</PanelMessage>}
      {periods.isPending && <BrandLoader area="section" />}
      {periods.data && (
        <ul className={styles.rows}>
          {periods.data.map((period) => (
            <TaxPeriodRow
              key={period.period}
              period={period}
              enough={canPay >= period.left}
              paying={payTax.isPending && payTax.variables === period.period}
              disabled={payTax.isPending}
              onPay={() => payTax.mutate(period.period)}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}

interface TaxPeriodRowProps {
  period: TaxPeriod;
  /** Whether there is a place with the whole sum: a tax is never paid in part. */
  enough: boolean;
  paying: boolean;
  disabled: boolean;
  onPay: () => void;
}

function TaxPeriodRow({ period, enough, paying, disabled, onPay }: TaxPeriodRowProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const money = (amount: number) => formatMoney(amount, 'UAH', language);
  const due = parseIsoDate(period.dueDate);
  const owes = period.left > 0;

  const details = [
    period.amount > 0 && t('business.taxes.amount', { amount: money(period.amount) }),
    owes && period.paid > 0 && t('business.taxes.alreadyPaid', { amount: money(period.paid) }),
    owes && t('business.taxes.due', { date: `${formatDayMonth(due, language)} ${due.year}` }),
  ].filter(Boolean);

  return (
    <li className={styles.row}>
      <span className={styles.rowText}>
        <span className={styles.rowName}>
          {taxPeriodName(period.period, language)}{' '}
          <Pill className={styles.status} colors={STATUS_COLORS[period.status]}>
            {t(`business.taxes.statuses.${period.status}`)}
          </Pill>
        </span>
        {details.length > 0 && <span className={styles.rowDetails}>{details.join(' · ')}</span>}
        {owes && !enough && <span className={styles.shortage}>{t('business.taxes.notEnough')}</span>}
      </span>
      {owes && enough && (
        <Button
          variant={period.status === 'ACCRUING' ? 'soft' : 'primary'}
          loading={paying}
          disabled={disabled}
          onClick={onPay}
        >
          {t('business.taxes.pay', { amount: money(period.left) })}
        </Button>
      )}
    </li>
  );
}
