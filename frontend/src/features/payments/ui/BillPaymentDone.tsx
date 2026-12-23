import { useTranslation } from 'react-i18next';
import { ReceiptActions } from '@/features/receipts/ui/ReceiptActions';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatMoney } from '@/shared/lib/money';
import { formatUaPhone } from '@/shared/lib/phone';
import { Button } from '@/shared/ui/Button/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import type { PaymentStatus } from '../api/paymentsApi';
import { useBillPaymentResult } from '../model/billPayments';
import type { BillPaymentResult } from './BillPaymentForm';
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

interface BillPaymentDoneProps {
  result: BillPaymentResult;
  source: TransferSource;
  onAnother: () => void;
}

/** The bill after "pay": it waits here for the provider's answer and then shows the final result. */
export function BillPaymentDone({ result, source, onAnother }: BillPaymentDoneProps) {
  const { t } = useTranslation();
  const payment = useBillPaymentResult(result.payment);
  const { provider } = result;
  const money = (amount: number) => formatMoney(amount, payment.currency, currentLanguage());
  const byPhone = provider.category === 'MOBILE';

  return (
    <PaymentOutcome
      tone={TONES[payment.status]}
      title={t(`payments.done.titles.${payment.status}`)}
      amount={money(payment.amount)}
      note={payment.status === 'COMPLETED' ? undefined : t(`payments.done.notes.${payment.status}`)}
      facts={[
        { label: t('payments.done.provider'), value: provider.name },
        {
          label: t(`payments.accountNumber.${byPhone ? 'phone' : 'account'}`),
          value: byPhone ? formatUaPhone(result.accountNumber) : result.accountNumber,
          mono: true,
        },
        { label: t('transfers.done.from'), value: <SourceName source={source} /> },
        { label: t('transfers.fee.fee'), value: money(payment.fee) },
      ]}
    >
      {payment.status === 'COMPLETED' && <ReceiptActions paymentId={payment.id} />}
      <PaymentOutcomeButtons>
        <Button onClick={onAnother}>{t('payments.done.another')}</Button>
        <ButtonLink variant="soft" to={`/accounts?currency=${payment.currency}`}>
          {t('transfers.done.toAccount')}
        </ButtonLink>
      </PaymentOutcomeButtons>
    </PaymentOutcome>
  );
}
