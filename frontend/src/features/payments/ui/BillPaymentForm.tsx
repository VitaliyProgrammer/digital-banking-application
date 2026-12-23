import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, type FocusEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/shared/api/ApiError';
import { applyFieldErrors, useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { formatUaPhone } from '@/shared/lib/phone';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { TextField } from '@/shared/ui/TextField/TextField';
import type { Payment, Provider } from '../api/paymentsApi';
import { useBillFeeQuote, usePayBill } from '../model/billPayments';
import {
  billAmountSchema,
  billPaymentSchema,
  type BillPaymentFormInput,
  type BillPaymentFormOutput,
} from '../model/billPaymentSchema';
import { FeeSummary } from './FeeSummary';
import type { TransferSource } from './SourcePicker';
import styles from './TransferForm.module.css';

const FEE_QUOTE_DELAY_MS = 300;

export interface BillPaymentResult {
  payment: Payment;
  provider: Provider;
  accountNumber: string;
}

interface BillPaymentFormProps {
  provider: Provider;
  source: TransferSource;
  onDone: (result: BillPaymentResult) => void;
}

/** What to pay the chosen provider. Mount it with the provider as the key: another provider, another bill. */
export function BillPaymentForm({ provider, source, onDone }: BillPaymentFormProps) {
  const { t } = useTranslation();
  const fieldErrorText = useFieldErrorText();
  const requestErrorText = useRequestErrorText();
  const payBill = usePayBill();
  const [failure, setFailure] = useState<string | null>(null);
  const schema = useMemo(() => billPaymentSchema(provider.category), [provider.category]);
  const byPhone = provider.category === 'MOBILE';
  const accountKind = byPhone ? 'phone' : 'account';

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors },
  } = useForm<BillPaymentFormInput, unknown, BillPaymentFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { accountNumber: '', amount: '' },
  });

  const typedAmount = useWatch({ control, name: 'amount' });
  const settledAmount = useDebouncedValue(typedAmount, FEE_QUOTE_DELAY_MS);
  const amount = useMemo(() => billAmountSchema.safeParse(settledAmount).data, [settledAmount]);
  const feeQuote = useBillFeeQuote(provider.id, amount);

  const onSubmit = ({ accountNumber, amount: sum }: BillPaymentFormOutput) => {
    setFailure(null);
    payBill.mutate(
      { providerId: provider.id, accountNumber, fromAccountId: source.id, amount: sum },
      {
        onSuccess: (payment) => onDone({ payment, provider, accountNumber }),
        onError: (error) => {
          if (error instanceof ApiError && error.code === 'insufficient-funds') {
            setError('amount', { type: 'server', message: error.message });
          } else if (!applyFieldErrors(error, setError)) {
            setFailure(requestErrorText(error));
          }
        },
      },
    );
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.pair}>
        <TextField
          label={t(`payments.accountNumber.${accountKind}`)}
          placeholder={t(`payments.accountNumber.placeholder.${accountKind}`)}
          inputMode={byPhone ? 'tel' : 'text'}
          autoComplete="off"
          spellCheck={false}
          hint={t(`payments.accountNumber.hint.${accountKind}`)}
          error={fieldErrorText(errors.accountNumber)}
          {...register('accountNumber', {
            onBlur: (event: FocusEvent<HTMLInputElement>) => {
              if (byPhone) {
                setValue('accountNumber', formatUaPhone(event.target.value));
              }
            },
          })}
        />
        <TextField
          label={t('payments.amount')}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          error={fieldErrorText(errors.amount)}
          endAdornment={<span className={styles.currency}>{source.currency}</span>}
          {...register('amount')}
        />
      </div>

      <FeeSummary
        source={source}
        quote={amount === undefined ? undefined : feeQuote.data}
        stale={feeQuote.isPlaceholderData || typedAmount !== settledAmount}
        failed={feeQuote.isError}
      />

      {failure && <FormAlert tone="error">{failure}</FormAlert>}

      <Button type="submit" fullWidth loading={payBill.isPending}>
        {t('payments.submit')}
      </Button>
    </form>
  );
}
