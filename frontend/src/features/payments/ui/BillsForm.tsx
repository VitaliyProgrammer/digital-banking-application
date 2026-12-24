import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { formatMoney } from '@/shared/lib/money';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { TextField } from '@/shared/ui/TextField/TextField';
import type { BillBatchRequest, PaidCompany, Payment, Provider } from '../api/paymentsApi';
import { useBillsFeeQuote, usePaidCompanies, usePayBills } from '../model/billPayments';
import { emptyBill, providerOf, savedNames, toRequestBill } from '../model/billsDraft';
import {
  billAmountSchema,
  billsSchema,
  HOME_SERVICES,
  type BillsFormInput,
  type BillsFormOutput,
  type HomeService,
} from '../model/billsSchema';
import { BillRow } from './BillRow';
import styles from './BillsForm.module.css';
import { FeeSummary } from './FeeSummary';
import { ServicePicker } from './ServicePicker';
import type { TransferSource } from './SourcePicker';

const FEE_QUOTE_DELAY_MS = 300;
const NONE_SAVED: PaidCompany[] = [];

export interface BillsResult {
  request: BillBatchRequest;
  /** In the order of the request's bills. */
  payments: Payment[];
  /** What was typed, to start the next payment from. */
  typed: BillsFormInput;
}

interface BillsFormProps {
  /** Of every currency; the card pays those of its own. */
  providers: Provider[];
  /** The card that pays. */
  source: TransferSource;
  initial: BillsFormInput;
  onDone: (result: BillsResult) => void;
}

/** The bills of a home. First only what to pay for; the home and the sum to pay appear with the first service. */
export function BillsForm({ providers: allProviders, source, initial, onDone }: BillsFormProps) {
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
    setError,
    control,
    formState: { errors },
  } = useForm<BillsFormInput, unknown, BillsFormOutput>({
    resolver: zodResolver(billsSchema),
    defaultValues: initial,
  });
  const { fields: bills, append, remove } = useFieldArray({ control, name: 'bills' });

  const { currency } = source;
  const providers = useMemo(
    () => allProviders.filter((provider) => provider.currency === currency),
    [allProviders, currency],
  );
  const services = HOME_SERVICES.filter((service) => providerOf(providers, service));
  const { data: allSaved = NONE_SAVED } = usePaidCompanies();
  const saved = useMemo(() => allSaved.filter((item) => item.currency === currency), [allSaved, currency]);

  // A company paid before in another currency is hardly the one for this card; a new name stays.
  useEffect(() => {
    getValues('bills').forEach(({ category, company }, index) => {
      const isIn = (list: PaidCompany[]) => savedNames(list, category, 'companyName').includes(company);
      if (isIn(allSaved) && !isIn(saved)) {
        setValue(`bills.${index}.company`, '');
      }
    });
  }, [allSaved, saved, getValues, setValue]);

  const toggle = (service: HomeService) => {
    setFailure(null);
    const index = bills.findIndex(({ category }) => category === service);
    if (index < 0) {
      // The company of a home rarely changes, so the last one is already filled in. OTHER is a new thing every time.
      const last = service === 'OTHER' ? undefined : savedNames(saved, service, 'companyName')[0];
      append(emptyBill(service, last), { shouldFocus: false });
    } else {
      remove(index);
    }
  };

  // As text, so that the delay compares what is typed and not the identity of an object.
  const watched = useWatch({ control, name: 'bills' });
  const typed = JSON.stringify(watched.map(({ category, amount }) => ({ category, amount })));
  const settled = useDebouncedValue(typed, FEE_QUOTE_DELAY_MS);
  const priced = useMemo(
    () =>
      (JSON.parse(settled) as Pick<BillsFormInput['bills'][number], 'category' | 'amount'>[]).flatMap(
        (bill) => {
          const amount = billAmountSchema.safeParse(bill.amount).data;
          // The fee depends on the service, not on the company, so it is known before the company is chosen.
          const providerId = providerOf(providers, bill.category)?.id;
          return amount === undefined || !providerId ? [] : [{ providerId, amount }];
        },
      ),
    [settled, providers],
  );
  const feeQuote = useBillsFeeQuote(priced);
  const stale = feeQuote.isPlaceholderData || typed !== settled;
  const quote = priced.length === 0 ? undefined : feeQuote.data;

  const onSubmit = ({ bills: filled, accountNumber, ...payer }: BillsFormOutput) => {
    setFailure(null);
    const requestBills = filled.flatMap((bill, index) => {
      const provider = providerOf(providers, bill.category);
      if (!provider) {
        setError(`bills.${index}.company`, { message: 'validation.company' });
        return [];
      }
      return [toRequestBill(bill, provider, accountNumber)];
    });
    if (requestBills.length < filled.length) {
      return;
    }

    const request: BillBatchRequest = { ...payer, fromCardId: source.id, bills: requestBills };
    payBills.mutate(request, {
      onSuccess: (payments) => onDone({ request, payments, typed: getValues() }),
      onError: (error) => setFailure(requestErrorText(error)),
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <fieldset className={styles.section}>
        <legend className={styles.legend}>{t('payments.bills.services')}</legend>
        <ServicePicker services={services} chosen={bills.map(({ category }) => category)} onToggle={toggle} />
      </fieldset>

      {bills.length > 0 && (
        <>
          <div className={styles.bills}>
            {bills.map(({ id, category }, index) => (
              <BillRow
                key={id}
                index={index}
                category={category}
                companies={savedNames(saved, category, 'companyName')}
                serviceNames={savedNames(saved, category, 'serviceName')}
                currency={currency}
                control={control}
                register={register}
                errors={errors}
                onRemove={() => remove(index)}
              />
            ))}
          </div>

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

          <FeeSummary source={source} quote={quote} stale={stale} failed={feeQuote.isError} />

          {failure && <FormAlert tone="error">{failure}</FormAlert>}

          <Button type="submit" fullWidth loading={payBills.isPending}>
            {quote && !stale
              ? t('payments.bills.submitTotal', {
                  total: formatMoney(quote.total, currency, currentLanguage()),
                })
              : t('payments.bills.submit')}
          </Button>
        </>
      )}
    </form>
  );
}
