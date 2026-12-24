import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { SelectField } from '@/shared/ui/SelectField/SelectField';
import { TextField } from '@/shared/ui/TextField/TextField';
import type { BillBatchRequest, Payment, Provider } from '../api/paymentsApi';
import { useBillsFeeQuote, usePayBills, type Bill } from '../model/billPayments';
import {
  billAmountSchema,
  billsSchema,
  HOME_SERVICES,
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
  /** What was typed, to start the next payment from. */
  typed: BillsFormInput;
}

interface BillsFormProps {
  /** Only those the card can pay: the companies of its currency. */
  providers: Provider[];
  /** The card that pays. */
  source: TransferSource;
  initial: BillsFormInput;
  onDone: (result: BillsResult) => void;
}

/** The bills of a home: the payer, the address and the account once, then a company and a sum for any service. */
export function BillsForm({ providers, source, initial, onDone }: BillsFormProps) {
  const { t } = useTranslation();
  const fieldErrorText = useFieldErrorText();
  const requestErrorText = useRequestErrorText();
  const payBills = usePayBills();
  const [failure, setFailure] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    setFocus,
    control,
    formState: { errors },
  } = useForm<BillsFormInput, unknown, BillsFormOutput>({
    resolver: zodResolver(billsSchema),
    defaultValues: initial,
  });

  const services = HOME_SERVICES.map((category) => ({
    category,
    companies: providers.filter((provider) => provider.category === category),
  })).filter(({ companies }) => companies.length > 0);

  const otherProvider = providers.find(({ category }) => category === 'OTHER');

  // A card in another currency pays other companies: a choice it cannot pay is cleared, the rest stays as typed.
  useEffect(() => {
    HOME_SERVICES.forEach((category) => {
      const chosen = getValues(`services.${category}.providerId`);
      if (chosen && !providers.some(({ id }) => id === chosen)) {
        setValue(`services.${category}.providerId`, '');
      }
    });
  }, [providers, getValues, setValue]);

  // As text, so that the delay compares what is typed and not the identity of an object.
  const typed = JSON.stringify(useWatch({ control, name: ['services', 'other.amount'] }));
  const settled = useDebouncedValue(typed, FEE_QUOTE_DELAY_MS);
  const priced = useMemo(() => {
    const [values, otherAmount] = JSON.parse(settled) as [BillsFormInput['services'], string];
    // The fee depends on the service, not on the company, so it is known before the company is chosen.
    const price = (category: Provider['category'], typedAmount: string): Bill[] => {
      const amount = billAmountSchema.safeParse(typedAmount).data;
      const providerId = providers.find((provider) => provider.category === category)?.id;
      return amount === undefined || !providerId ? [] : [{ providerId, amount }];
    };
    return [
      ...HOME_SERVICES.flatMap((category) => price(category, values[category].amount)),
      ...price('OTHER', otherAmount),
    ];
  }, [settled, providers]);
  const feeQuote = useBillsFeeQuote(priced);

  const onSubmit = ({ services: filled, other, accountNumber, ...payer }: BillsFormOutput) => {
    setFailure(null);
    const bills: BillBatchRequest['bills'] = HOME_SERVICES.flatMap((category) => {
      const bill = filled[category];
      return bill ? [{ ...bill, accountNumber }] : [];
    });

    if (other && otherProvider) {
      bills.push({ ...other, providerId: otherProvider.id, accountNumber });
    }

    if (bills.length === 0) {
      setFailure(t('payments.bills.noAmounts'));
      if (services[0]) {
        setFocus(`services.${services[0].category}.amount`);
      }
      return;
    }

    const request: BillBatchRequest = { ...payer, fromCardId: source.id, bills };
    payBills.mutate(request, {
      onSuccess: (payments) => onDone({ request, payments, typed: getValues() }),
      onError: (error) => setFailure(requestErrorText(error)),
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <fieldset className={styles.section}>
        <legend className={styles.legend}>{t('payments.bills.payer')}</legend>
        <div className={styles.pair}>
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
        </div>
        <div className={styles.place}>
          <TextField
            label={t('payments.bills.city')}
            placeholder={t('payments.bills.cityExample')}
            autoComplete="address-level2"
            error={fieldErrorText(errors.city)}
            {...register('city')}
          />
          <TextField
            label={t('payments.bills.street')}
            placeholder={t('payments.bills.streetExample')}
            autoComplete="address-line1"
            error={fieldErrorText(errors.address)}
            {...register('address')}
          />
          <TextField
            label={t('payments.bills.apartment')}
            placeholder={t('payments.bills.apartmentExample')}
            autoComplete="address-line2"
            error={fieldErrorText(errors.apartment)}
            {...register('apartment')}
          />
        </div>
        <p className={styles.hint}>{t('payments.bills.apartmentHint')}</p>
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
        <legend className={styles.legend}>{t('payments.bills.services')}</legend>
        <p className={styles.subtitle}>{t('payments.bills.servicesHint')}</p>
        {services.map(({ category, companies }) => (
          <div
            key={category}
            className={cn(styles.service, styles.listed)}
            role="group"
            aria-label={t(`payments.categories.${category}`)}
          >
            <div className={styles.name}>
              <CategoryIcon category={category} />
              {t(`payments.categories.${category}`)}
            </div>
            <div className={styles.bill}>
              <SelectField
                label={t('payments.company')}
                placeholder={t('payments.chooseCompany')}
                options={companies.map(({ id, name }) => ({ value: id, label: name }))}
                error={fieldErrorText(errors.services?.[category]?.providerId)}
                {...register(`services.${category}.providerId`)}
              />
              <TextField
                label={t('payments.amount')}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                error={fieldErrorText(errors.services?.[category]?.amount)}
                endAdornment={<span className={styles.currency}>{source.currency}</span>}
                {...register(`services.${category}.amount`)}
              />
            </div>
          </div>
        ))}
        {otherProvider && (
          <div className={styles.service} role="group" aria-label={t('payments.categories.OTHER')}>
            <div className={styles.name}>
              <CategoryIcon category="OTHER" />
              {t('payments.categories.OTHER')}
            </div>
            <div className={styles.other}>
              <TextField
                label={t('payments.bills.otherService')}
                placeholder={t('payments.bills.otherServiceExample')}
                autoComplete="off"
                error={fieldErrorText(errors.other?.serviceName)}
                {...register('other.serviceName')}
              />
              <TextField
                label={t('payments.bills.otherCompany')}
                placeholder={t('payments.bills.otherCompanyExample')}
                autoComplete="off"
                error={fieldErrorText(errors.other?.companyName)}
                {...register('other.companyName')}
              />
              <TextField
                label={t('payments.amount')}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                error={fieldErrorText(errors.other?.amount)}
                endAdornment={<span className={styles.currency}>{source.currency}</span>}
                {...register('other.amount')}
              />
            </div>
          </div>
        )}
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
