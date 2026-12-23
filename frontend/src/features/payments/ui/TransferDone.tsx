import { useTranslation } from 'react-i18next';
import { ReceiptActions } from '@/features/receipts/ui/ReceiptActions';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { PaymentOutcome, PaymentOutcomeButtons, type PaymentFact } from './PaymentOutcome';
import { SourceName } from './SourceName';
import type { TransferResult } from './TransferForm';
import styles from './TransferDone.module.css';

interface TransferDoneProps {
  result: TransferResult;
  onAnother: () => void;
}

/** The transfer as a receipt: the amount, from where, to whom and for what fee. */
export function TransferDone({ result: { payment, source, recipient }, onAnother }: TransferDoneProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const money = (amount: number) => formatMoney(amount, payment.currency, language);
  const completed = payment.status === 'COMPLETED';

  const facts: PaymentFact[] = [
    { label: t('transfers.done.from'), value: <SourceName source={source} /> },
    {
      label: t('transfers.done.to'),
      mono: true,
      value: recipient.map((part) => (
        <span key={part} className={styles.part}>
          {part}
        </span>
      )),
    },
    { label: t('transfers.fee.fee'), value: payment.fee > 0 ? money(payment.fee) : t('transfers.fee.free') },
  ];
  if (payment.description) {
    facts.push({ label: t('transfers.done.description'), value: payment.description });
  }

  return (
    <PaymentOutcome
      tone={completed ? 'success' : 'waiting'}
      title={completed ? t('transfers.done.title') : t('transfers.done.processing')}
      amount={money(payment.amount)}
      facts={facts}
    >
      {completed && <ReceiptActions paymentId={payment.id} />}
      <PaymentOutcomeButtons>
        <Button onClick={onAnother}>{t('transfers.done.another')}</Button>
        <ButtonLink variant="soft" to={`/accounts?currency=${payment.currency}`}>
          {t('transfers.done.toAccount')}
        </ButtonLink>
      </PaymentOutcomeButtons>
    </PaymentOutcome>
  );
}
