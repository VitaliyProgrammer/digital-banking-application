import { useTranslation } from 'react-i18next';
import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import { ReceiptActions } from '@/features/receipts/ui/ReceiptActions';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatMoney, sumMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import type { Payment, Provider } from '../api/paymentsApi';
import { useBillPaymentResults } from '../model/billPayments';
import { CategoryIcon } from './CategoryIcon';
import { PaymentOutcome, PaymentOutcomeButtons } from './PaymentOutcome';
import { SourceName } from './SourceName';
import type { TransferSource } from './SourcePicker';
import styles from './BillsDone.module.css';
import type { BillsResult } from './BillsForm';

type Outcome = 'waiting' | 'success' | 'partial' | 'failure';

function outcomeOf(payments: Payment[]): Outcome {
  const failed = payments.filter(({ status }) => status === 'FAILED').length;
  if (failed === payments.length) {
    return 'failure';
  }
  if (payments.some(({ status }) => status !== 'FAILED' && status !== 'COMPLETED')) {
    return 'waiting';
  }
  return failed > 0 ? 'partial' : 'success';
}

const TONES = { waiting: 'waiting', success: 'success', partial: 'failure', failure: 'failure' } as const;

interface BillsDoneProps {
  result: BillsResult;
  providers: Provider[];
  source: TransferSource;
  /** With the services whose bills were refused: those are worth trying again. */
  onAnother: (refused: ProviderCategory[]) => void;
}

/** Every bill after "pay": each provider answers for itself, so each has its own result. */
export function BillsDone({ result, providers, source, onAnother }: BillsDoneProps) {
  const { t } = useTranslation();
  const payments = useBillPaymentResults(result.payments);
  const { request } = result;
  const money = (amount: number) => formatMoney(amount, source.currency, currentLanguage());
  const outcome = outcomeOf(payments);
  const address = [
    request.city,
    request.address,
    request.apartment && t('payments.bills.done.apartment', { number: request.apartment }),
  ]
    .filter(Boolean)
    .join(', ');
  const refused = request.bills
    .filter((_, index) => payments[index]?.status === 'FAILED')
    .flatMap(({ providerId }) => providers.find(({ id }) => id === providerId)?.category ?? []);
  const paid = payments.find(({ status }) => status === 'COMPLETED');
  // The money of a refused bill is back, so it is not a part of what was paid.
  const charged = outcome === 'failure' ? payments : payments.filter(({ status }) => status !== 'FAILED');

  return (
    <PaymentOutcome
      tone={TONES[outcome]}
      title={t(`payments.bills.done.titles.${outcome}`)}
      amount={money(sumMoney(charged.map(({ amount }) => amount)))}
      note={outcome === 'success' ? undefined : t(`payments.bills.done.notes.${outcome}`)}
      facts={[
        { label: t('payments.bills.done.payer'), value: `${request.lastName} ${request.firstName}` },
        { label: t('payments.bills.done.address'), value: address },
        { label: t('transfers.done.from'), value: <SourceName source={source} /> },
        { label: t('transfers.fee.fee'), value: money(sumMoney(charged.map(({ fee }) => fee))) },
      ]}
    >
      <ul className={styles.bills} aria-label={t('payments.bills.done.bills')}>
        {payments.map((payment, index) => {
          const bill = request.bills[index];
          const provider = providers.find(({ id }) => id === bill?.providerId);
          return (
            provider && (
              <li key={payment.id} className={styles.bill}>
                <div className={styles.line}>
                  <CategoryIcon category={provider.category} />
                  <span className={styles.text}>
                    <span className={styles.name}>
                      {bill?.serviceName ?? t(`payments.categories.${provider.category}`)}
                    </span>
                    <span className={styles.status}>
                      {bill?.companyName ?? provider.name}, {bill?.accountNumber} ·{' '}
                      {t(`payments.bills.done.statuses.${payment.status}`)}
                    </span>
                    {payment.failureReason && <span className={styles.reason}>{payment.failureReason}</span>}
                  </span>
                  <span className={styles.amount}>{money(payment.amount)}</span>
                </div>
              </li>
            )
          );
        })}
      </ul>

      {/* One receipt for everything that was paid; the bank gives it when every provider has answered. */}
      {outcome !== 'waiting' && paid && <ReceiptActions paymentId={paid.id} />}

      <PaymentOutcomeButtons>
        <Button onClick={() => onAnother(refused)}>
          {t(refused.length > 0 ? 'payments.bills.done.retry' : 'payments.bills.done.another')}
        </Button>
        <ButtonLink variant="soft" to={`/accounts?currency=${source.currency}`}>
          {t('transfers.done.toAccount')}
        </ButtonLink>
      </PaymentOutcomeButtons>
    </PaymentOutcome>
  );
}
