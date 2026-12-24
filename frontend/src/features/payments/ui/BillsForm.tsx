import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState, type FocusEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth/model/AuthContext';
import { useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { formatUaPhone } from '@/shared/lib/phone';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { TextField } from '@/shared/ui/TextField/TextField';
import type { BillBatchRequest, Payment, Provider } from '../api/paymentsApi';
import { useBillsFeeQuote, usePayBills, type Bill } from '../model/billPayments';
import {
  billAmountSchema,
  billsSchema,
  type BillsFormInput,
  type BillsFormOutput,
} from '../model/billsSchema';
import { CategoryIcon } from './CategoryIcon';
import { FeeSummary } from './FeeSummary';
import type { TransferSource } from './SourcePicker';
import styles from './BillsForm.module.css';

const FEE_QUOTE_DELAY_MS = 300;

export interface BillsResult {
  request: BillBatchRequest;
  /** In the order of the request's bills. */
  payments: Payment[];
}

interface BillsFormProps {
  providers: Provider[];
  source: TransferSource;
  onDone: (result: BillsResult) => void;
}

/** Everything a home pays for: the payer, the address and the account once, and a sum for any of the services. */
export function BillsForm({ providers, source, onDone }: BillsFormProps) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const fieldErrorText = useFieldErrorText();
  const requestErrorText = useRequestErrorText();
  const payBills = usePayBills();
  const [failure, setFailure] = useState<string | null>(null);
  const schema = useMemo(() => {
    const mobile = new Set(providers.filter(({ category }) => category === 'MOBILE').map(({ id }) => id));
    return billsSchema((providerId) => mobile.has(providerId));
  }, [providers]);

  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    control,
    formState: { errors },
  } = useForm<BillsFormInput, unknown, BillsFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      lastName: user.lastName,
      firstName: user.firstName,
      city: '',
      address: '',
      accountNumber: '',
      phone: '',
      amounts: Object.fromEntries(providers.map(({ id }) => [id, ''])),
    },
  });

  // As text, so that the delay compares what is typed and not the identity of an object.
  const typed = JSON.stringify(useWatch({ control, name: 'amounts' }));
  const settled = useDebouncedValue(typed, FEE_QUOTE_DELAY_MS);
  const priced = useMemo(() => {
    const amounts = JSON.parse(settled) as Record<string, string>;
    return Object.entries(amounts).flatMap(([providerId, text]): Bill[] => {
      const amount = billAmountSchema.safeParse(text).data;
      return amount === undefined ? [] : [{ providerId, amount }];
    });
  }, [settled]);
  const feeQuote = useBillsFeeQuote(priced);

  const onSubmit = ({ amounts, accountNumber, phone, ...payer }: BillsFormOutput) => {
    setFailure(null);
    const bills = providers.flatMap(({ id, category }): BillBatchRequest['bills'] => {
      const amount = amounts[id];
      const number = category === 'MOBILE' ? phone : accountNumber;
      return amount === undefined || number === undefined
        ? []
        : [{ providerId: id, accountNumber: number, amount }];
    });

    if (bills.length === 0) {
      setFailure(t('payments.bills.noAmounts'));
      if (providers[0]) {
        setFocus(`amounts.${providers[0].id}`);
      }
      return;
    }

    const request: BillBatchRequest = { ...payer, fromAccountId: source.id, bills };
    payBills.mutate(request, {
      onSuccess: (payments) => onDone({ request, payments }),
      onError: (error) => setFailure(requestErrorText(error)),
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <fieldset className={styles.section}>
        <legend className={styles.legend}>{t('payments.bills.payer')}</legend>
        <div className={styles.fields}>
          <TextField
            label={t('auth.fields.lastName')}
            autoComplete="family-name"
            error={fieldErrorText(errors.lastName)}
            {...register('lastName')}
          />
          <TextField
            label={t('auth.fields.firstName')}
            autoComplete="given-name"
            error={fieldErrorText(errors.firstName)}
            {...register('firstName')}
          />
          <TextField
            label={t('payments.bills.city')}
            placeholder={t('payments.bills.cityExample')}
            autoComplete="address-level2"
            error={fieldErrorText(errors.city)}
            {...register('city')}
          />
          <TextField
            label={t('payments.bills.address')}
            placeholder={t('payments.bills.addressExample')}
            autoComplete="street-address"
            error={fieldErrorText(errors.address)}
            {...register('address')}
          />
        </div>
        <TextField
          label={t('payments.accountNumber.account')}
          placeholder={t('payments.accountNumber.placeholder.account')}
          hint={t('payments.bills.accountHint')}
          autoComplete="off"
          spellCheck={false}
          error={fieldErrorText(errors.accountNumber)}
          {...register('accountNumber')}
        />
      </fieldset>

      <fieldset className={styles.section}>
        <legend className={styles.legend}>{t('payments.bills.amounts')}</legend>
        <p className={styles.hint}>{t('payments.bills.amountsHint')}</p>
        <div className={styles.fields}>
          {providers.map((provider) => (
            <div key={provider.id} className={styles.service}>
              <CategoryIcon category={provider.category} />
              <div className={styles.amount}>
                <TextField
                  label={t(`payments.categories.${provider.category}`)}
                  hint={provider.name}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0,00"
                  error={fieldErrorText(errors.amounts?.[provider.id])}
                  endAdornment={<span className={styles.currency}>{source.currency}</span>}
                  {...register(`amounts.${provider.id}`)}
                />
                {provider.category === 'MOBILE' && (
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
                )}
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <FeeSummary
        source={source}
        quote={priced.length === 0 ? undefined : feeQuote.data}
        stale={feeQuote.isPlaceholderData || typed !== settled}
        failed={feeQuote.isError}
      />

      {failure && <FormAlert tone="error">{failure}</FormAlert>}

      <Button type="submit" fullWidth loading={payBills.isPending}>
        {t('payments.bills.submit')}
      </Button>
    </form>
  );
}
