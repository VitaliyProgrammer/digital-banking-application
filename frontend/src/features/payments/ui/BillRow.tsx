import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useFieldErrorText } from '@/shared/lib/forms';
import type { Currency } from '@/shared/lib/money';
import { ComboField } from '@/shared/ui/ComboField/ComboField';
import { CrossIcon } from '@/shared/ui/icons';
import { TextField } from '@/shared/ui/TextField/TextField';
import type { BillsFormInput, BillsFormOutput, HomeService } from '../model/billsSchema';
import styles from './BillsForm.module.css';
import { CategoryIcon } from './CategoryIcon';

interface BillRowProps {
  index: number;
  category: HomeService;
  /** Typed in earlier bills. */
  companies: string[];
  serviceNames: string[];
  currency: Currency;
  control: Control<BillsFormInput, unknown, BillsFormOutput>;
  register: UseFormRegister<BillsFormInput>;
  errors: FieldErrors<BillsFormInput>;
  onRemove: () => void;
}

/** One chosen service: to whom and how much. */
export function BillRow({
  index,
  category,
  companies,
  serviceNames,
  currency,
  control,
  register,
  errors,
  onRemove,
}: BillRowProps) {
  const { t } = useTranslation();
  const fieldErrorText = useFieldErrorText();
  const name = t(`payments.categories.${category}`);
  const error = errors.bills?.[index];
  const isOther = category === 'OTHER';

  return (
    <div className={styles.bill} role="group" aria-label={name}>
      <div className={styles.name}>
        <CategoryIcon category={category} />
        {name}
      </div>
      <div className={cn(styles.fields, isOther && styles.other)}>
        {isOther && (
          <Controller
            control={control}
            name={`bills.${index}.serviceName`}
            render={({ field: { ref, value, onChange, onBlur } }) => (
              <ComboField
                ref={ref}
                label={t('payments.bills.otherService')}
                placeholder={t('payments.bills.otherServiceExample')}
                options={serviceNames}
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                error={fieldErrorText(error?.serviceName)}
              />
            )}
          />
        )}
        <Controller
          control={control}
          name={`bills.${index}.company`}
          render={({ field: { ref, value, onChange, onBlur } }) => (
            <ComboField
              ref={ref}
              label={t(isOther ? 'payments.bills.otherCompany' : 'payments.company')}
              placeholder={t(
                isOther ? 'payments.bills.otherCompanyExample' : 'payments.bills.companyExample',
              )}
              options={companies}
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              error={fieldErrorText(error?.company)}
            />
          )}
        />
        <TextField
          label={t('payments.amount')}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          error={fieldErrorText(error?.amount)}
          endAdornment={<span className={styles.currency}>{currency}</span>}
          {...register(`bills.${index}.amount`)}
        />
      </div>
      <button
        type="button"
        className={styles.remove}
        aria-label={t('payments.bills.remove', { service: name })}
        onClick={onRemove}
      >
        <CrossIcon size={16} />
      </button>
    </div>
  );
}
