import { useTranslation } from 'react-i18next';
import {
  PaymentOutcome,
  PaymentOutcomeButtons,
  type PaymentFact,
} from '@/features/payments/ui/PaymentOutcome';
import { SourceName } from '@/features/payments/ui/SourceName';
import { ReceiptActions } from '@/features/receipts/ui/ReceiptActions';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { rateText } from '../model/rateText';
import type { ExchangeResult } from './ExchangeForm';

interface ExchangeDoneProps {
  result: ExchangeResult;
  onAnother: () => void;
}

/** The exchange as a receipt: what arrived, what it cost and at what rate. */
export function ExchangeDone({ result: { payment, quote, source, target }, onAnother }: ExchangeDoneProps) {
  const { t } = useTranslation();
  const language = currentLanguage();

  const facts: PaymentFact[] = [
    { label: t('exchange.done.sold'), value: formatMoney(quote.sellAmount, quote.fromCurrency, language) },
    { label: t('exchange.done.rate'), value: rateText(quote, language) },
    { label: t('exchange.done.from'), value: <SourceName source={source} /> },
    { label: t('exchange.done.to'), value: <SourceName source={target} /> },
  ];

  return (
    <PaymentOutcome
      tone="success"
      title={t('exchange.done.title')}
      amount={`+${formatMoney(quote.buyAmount, quote.toCurrency, language)}`}
      facts={facts}
    >
      <ReceiptActions paymentId={payment.id} />
      <PaymentOutcomeButtons>
        <Button onClick={onAnother}>{t('exchange.done.another')}</Button>
        <ButtonLink variant="soft" to={`/accounts?currency=${quote.toCurrency}`}>
          {t('exchange.done.toAccount')}
        </ButtonLink>
      </PaymentOutcomeButtons>
    </PaymentOutcome>
  );
}
