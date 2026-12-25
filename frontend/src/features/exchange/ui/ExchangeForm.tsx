import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ACCOUNT_CURRENCIES } from '@/features/accounts/model/clientAccounts';
import { paymentsApi, type Payment } from '@/features/payments/api/paymentsApi';
import { usePaymentMutation } from '@/features/payments/model/usePaymentMutation';
import { SourcePicker, type TransferSource } from '@/features/payments/ui/SourcePicker';
import { ApiError, NETWORK_ERROR_CODE } from '@/shared/api/ApiError';
import { currentLanguage } from '@/shared/i18n/i18n';
import { useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { formatMoney, type Currency } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import { TextField } from '@/shared/ui/TextField/TextField';
import { exchangeApi, type ExchangeQuote } from '../api/exchangeApi';
import { exchangeSchema, type ExchangeFormInput, type ExchangeFormOutput } from '../model/exchangeSchema';
import styles from './ExchangeForm.module.css';
import { QuoteCard } from './QuoteCard';

/**
 * How long the bank holds a price (banking.exchange-rates.quote-ttl). Counted from the answer rather than read
 * from `expiresAt`: a computer whose clock is a minute off would otherwise see every price as expired. The bank
 * has the last word and refuses a late exchange.
 */
const QUOTE_LIFETIME_MS = 30_000;

export interface ExchangeResult {
  payment: Payment;
  quote: ExchangeQuote;
  source: TransferSource;
  target: TransferSource;
}

interface ExchangeFormProps {
  /** Accounts in at least two currencies. */
  accounts: TransferSource[];
  initialSourceId: string;
  onDone: (result: ExchangeResult) => void;
}

/** First the bank's price, then the client's consent. Any change of the form drops the price it was asked for. */
export function ExchangeForm({ accounts, initialSourceId, onDone }: ExchangeFormProps) {
  const { t } = useTranslation();
  const fieldErrorText = useFieldErrorText();
  const requestErrorText = useRequestErrorText();
  const [sourceId, setSourceId] = useState(initialSourceId);
  const [targetCurrency, setTargetCurrency] = useState<Currency | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [offer, setOffer] = useState<{ quote: ExchangeQuote; deadline: number } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const getQuote = useMutation({ mutationFn: exchangeApi.quote });
  const exchange = usePaymentMutation(paymentsApi.exchange);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ExchangeFormInput, unknown, ExchangeFormOutput>({
    resolver: zodResolver(exchangeSchema),
    defaultValues: { amount: '' },
  });

  const source = accounts.find((item) => item.id === sourceId) ?? (accounts[0] as TransferSource);
  const currencies = ACCOUNT_CURRENCIES.filter(
    (currency) => currency !== source.currency && accounts.some((item) => item.currency === currency),
  );
  const bought = currencies.find((currency) => currency === targetCurrency) ?? (currencies[0] as Currency);
  // Every card has an account of its own, so there may be several to put the bought money on.
  const targets = accounts.filter((item) => item.currency === bought);
  const target = targets.find((item) => item.id === targetId) ?? (targets[0] as TransferSource);

  const dropOffer = () => {
    setOffer(null);
    setFailure(null);
  };

  const askPrice = handleSubmit(({ amount }) => {
    setFailure(null);
    if (amount > source.spendable) {
      const available = formatMoney(source.spendable, source.currency, currentLanguage());
      setError('amount', { type: 'balance', message: t('transfers.fee.notEnough', { amount: available }) });
      return;
    }
    getQuote.mutate(
      { fromAccountId: source.id, toAccountId: target.id, amount },
      {
        onSuccess: (quote) => setOffer({ quote, deadline: Date.now() + QUOTE_LIFETIME_MS }),
        onError: (error) => setFailure(requestErrorText(error)),
      },
    );
  });

  const accept = (quote: ExchangeQuote) => {
    setFailure(null);
    exchange.mutate(quote.id, {
      onSuccess: (payment) => onDone({ payment, quote, source, target }),
      onError: (error) => {
        setFailure(requestErrorText(error));
        // Refused by the bank: this price is of no use any more. After a lost answer it is kept, because
        // the same exchange must be asked for again to learn whether it went through.
        if (error instanceof ApiError && error.code !== NETWORK_ERROR_CODE) {
          setOffer(null);
        }
      },
    });
  };

  const busy = getQuote.isPending || exchange.isPending;

  return (
    <form className={styles.form} onSubmit={(event) => void askPrice(event)} noValidate>
      {/* While the bank answers, nothing may change: the price on the screen is always for what the form says. */}
      <fieldset className={styles.fields} disabled={busy}>
        <SourcePicker
          sources={accounts}
          value={source.id}
          onChange={(id) => {
            setSourceId(id);
            dropOffer();
          }}
        />

        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t('exchange.to')}</legend>
          <SegmentedControl
            name="target"
            segments={currencies.map((currency) => ({
              value: currency,
              label: t(`exchange.currencies.${currency}`),
            }))}
            value={bought}
            onChange={(currency) => {
              setTargetCurrency(currency);
              dropOffer();
            }}
          />
        </fieldset>

        {targets.length > 1 && (
          <SourcePicker
            name="target-account"
            legend={t('exchange.toAccount')}
            sources={targets}
            sizedFor={accounts.length}
            value={target.id}
            onChange={(id) => {
              setTargetId(id);
              dropOffer();
            }}
          />
        )}

        <TextField
          label={t('exchange.amount')}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          error={errors.amount?.type === 'balance' ? errors.amount.message : fieldErrorText(errors.amount)}
          endAdornment={<span className={styles.currency}>{source.currency}</span>}
          {...register('amount', { onChange: dropOffer })}
        />
      </fieldset>

      {failure && <FormAlert tone="error">{failure}</FormAlert>}

      {offer ? (
        <QuoteCard
          key={offer.quote.id}
          quote={offer.quote}
          deadline={offer.deadline}
          accepting={exchange.isPending}
          refreshing={getQuote.isPending}
          onAccept={() => accept(offer.quote)}
          onRefresh={() => void askPrice()}
        />
      ) : (
        <Button type="submit" fullWidth loading={getQuote.isPending}>
          {t('exchange.submit')}
        </Button>
      )}
    </form>
  );
}
