import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, type FocusEvent } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { formatUaPhone } from '@/shared/lib/phone';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { SelectField } from '@/shared/ui/SelectField/SelectField';
import { TextField } from '@/shared/ui/TextField/TextField';
import type { Payment, Provider } from '../api/paymentsApi';
import { useBillsFeeQuote, usePayBill } from '../model/billPayments';
import {
  billAmountSchema,
  mobileSchema,
  type MobileFormInput,
  type MobileFormOutput,
} from '../model/billsSchema';
import { FeeSummary } from './FeeSummary';
import type { TransferSource } from './SourcePicker';
import styles from './BillsForm.module.css';

const FEE_QUOTE_DELAY_MS = 300;

export interface MobileResult {
  payment: Payment;
  operator: Provider;
  phone: string;
}

interface MobileFormProps {
  operators: Provider[];
  /** The card that pays. */
  source: TransferSource;
  onDone: (result: MobileResult) => void;
}

/** A top-up of a mobile phone: no address and no personal account, only the operator, the number and the sum. */
export function MobileForm({ operators, source, onDone }: MobileFormProps) {
  const { t } = useTranslation();
  const fieldErrorText = useFieldErrorText();
  const requestErrorText = useRequestErrorText();
  const payBill = usePayBill();
  const [failure, setFailure] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<MobileFormInput, unknown, MobileFormOutput>({
    resolver: zodResolver(mobileSchema),
    defaultValues: { providerId: '', phone: '', amount: '' },
  });

  const typed = useWatch({ control, name: 'amount' });
  const settled = useDebouncedValue(typed, FEE_QUOTE_DELAY_MS);
  const priced = useMemo(() => {
    const amount = billAmountSchema.safeParse(settled).data;
    return amount === undefined || !operators[0] ? [] : [{ providerId: operators[0].id, amount }];
  }, [settled, operators]);
  const feeQuote = useBillsFeeQuote(priced);

  const onSubmit = ({ providerId, phone, amount }: MobileFormOutput) => {
    setFailure(null);
    payBill.mutate(
      { providerId, accountNumber: phone, fromCardId: source.id, amount },
      {
        onSuccess: (payment) => {
          const operator = operators.find(({ id }) => id === providerId);
          if (operator) {
            onDone({ payment, operator, phone });
          }
        },
        onError: (error) => setFailure(requestErrorText(error)),
      },
    );
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.mobile}>
        <Controller
          control={control}
          name="providerId"
          render={({ field }) => (
            <SelectField
              label={t('payments.mobile.operator')}
              placeholder={t('payments.mobile.chooseOperator')}
              options={operators.map(({ id, name }) => ({ value: id, label: name }))}
              error={fieldErrorText(errors.providerId)}
              {...field}
            />
          )}
        />
        <TextField
          label={t('payments.accountNumber.phone')}
          placeholder={t('payments.accountNumber.placeholder.phone')}
          inputMode="tel"
          autoComplete="tel"
          error={fieldErrorText(errors.phone)}
          {...register('phone', {
            onBlur: (event: FocusEvent<HTMLInputElement>) =>
              setValue('phone', formatUaPhone(event.target.value)),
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
        quote={priced.length === 0 ? undefined : feeQuote.data}
        stale={feeQuote.isPlaceholderData || typed !== settled}
        failed={feeQuote.isError}
      />

      {failure && <FormAlert tone="error">{failure}</FormAlert>}

      <Button type="submit" fullWidth loading={payBill.isPending}>
        {t('payments.mobile.submit')}
      </Button>
    </form>
  );
}
