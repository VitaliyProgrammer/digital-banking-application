import { useTranslation } from 'react-i18next';
import { ReceiptActions } from '@/features/receipts/ui/ReceiptActions';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatMoney } from '@/shared/lib/money';
import { formatUaPhone } from '@/shared/lib/phone';
import { Button } from '@/shared/ui/Button/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import type { PaymentStatus } from '../api/paymentsApi';
import { useBillPaymentResults } from '../model/billPayments';
import type { MobileResult } from './MobileForm';
import { PaymentOutcome, PaymentOutcomeButtons } from './PaymentOutcome';
import { SourceName } from './SourceName';
import type { TransferSource } from './SourcePicker';

const TONES: Record<PaymentStatus, 'success' | 'waiting' | 'failure'> = {
  PENDING: 'waiting',
  PROCESSING: 'waiting',
  UNKNOWN: 'waiting',
  COMPLETED: 'success',
  FAILED: 'failure',
};

interface MobileDoneProps {
  result: MobileResult;
  source: TransferSource;
  onAnother: () => void;
}

/** The top-up after "pay": it waits here for the operator's answer and then shows the final result. */
export function MobileDone({ result, source, onAnother }: MobileDoneProps) {
  const { t } = useTranslation();
  const [payment = result.payment] = useBillPaymentResults([result.payment]);
  const money = (amount: number) => formatMoney(amount, payment.currency, currentLanguage());

  return (
    <PaymentOutcome
      tone={TONES[payment.status]}
      title={t(`payments.mobile.done.titles.${payment.status}`)}
      amount={money(payment.amount)}
      note={
        payment.status === 'COMPLETED'
          ? undefined
          : [
              payment.failureReason && `${payment.failureReason}.`,
              t(`payments.mobile.done.notes.${payment.status}`),
            ]
              .filter(Boolean)
              .join(' ')
      }
      facts={[
        { label: t('payments.mobile.operator'), value: result.operator.name },
        {
          label: t('payments.accountNumber.phone'),
          value: formatUaPhone(result.phone),
          mono: true,
        },
        { label: t('transfers.done.from'), value: <SourceName source={source} /> },
        { label: t('transfers.fee.fee'), value: money(payment.fee) },
      ]}
    >
      {payment.status === 'COMPLETED' && <ReceiptActions paymentId={payment.id} />}
      <PaymentOutcomeButtons>
        <Button onClick={onAnother}>{t('payments.bills.done.another')}</Button>
        <ButtonLink variant="soft" to={`/accounts?currency=${payment.currency}`}>
          {t('transfers.done.toAccount')}
        </ButtonLink>
      </PaymentOutcomeButtons>
    </PaymentOutcome>
  );
}
