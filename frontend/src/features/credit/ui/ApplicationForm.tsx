import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { applyFieldErrors, useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import { QuickAmounts } from '@/shared/ui/QuickAmounts/QuickAmounts';
import { TextField } from '@/shared/ui/TextField/TextField';
import {
  CREDIT_LIMIT_MAX,
  CREDIT_LIMIT_MIN,
  creditLimitSchema,
  type CreditLimitFormInput,
  type CreditLimitFormOutput,
} from '../model/creditLimitSchema';
import type { useApplyForCredit } from '../model/queries';
import styles from './CreditPanels.module.css';

const QUICK_LIMITS = [5000, 10_000, 25_000, 50_000];

interface ApplicationFormProps {
  apply: ReturnType<typeof useApplyForCredit>;
  /** The limit is opened on the hryvnia universal card, so without one there is nothing to apply for. */
  hasUniversalCard: boolean;
}

export function ApplicationForm({ apply, hasUniversalCard }: ApplicationFormProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const fieldErrorText = useFieldErrorText();
  const requestErrorText = useRequestErrorText();
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<CreditLimitFormInput, unknown, CreditLimitFormOutput>({
    resolver: zodResolver(creditLimitSchema),
    defaultValues: { requestedLimit: '' },
  });

  if (!hasUniversalCard) {
    return (
      <Panel className={styles.panel}>
        <PanelTitle>{t('credit.application.title')}</PanelTitle>
        <p className={styles.note}>{t('credit.application.needCard')}</p>
        <ButtonLink className={styles.action} to="/cards">
          {t('credit.application.toCards')}
        </ButtonLink>
      </Panel>
    );
  }

  const whole = (amount: number) => formatMoney(amount, 'UAH', language, { wholeIfRound: true });

  const onSubmit = ({ requestedLimit }: CreditLimitFormOutput) =>
    apply.mutate(requestedLimit, {
      onSuccess: () => reset(),
      onError: (error) => applyFieldErrors(error, setError),
    });

  return (
    <Panel className={styles.panel}>
      <div>
        <PanelTitle>{t('credit.application.title')}</PanelTitle>
        <p className={styles.note}>{t('credit.application.subtitle')}</p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        {apply.isError && !errors.requestedLimit && (
          <FormAlert tone="error">{requestErrorText(apply.error)}</FormAlert>
        )}
        <TextField
          label={t('credit.application.amount')}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          hint={t('credit.application.hint', { min: whole(CREDIT_LIMIT_MIN), max: whole(CREDIT_LIMIT_MAX) })}
          error={fieldErrorText(errors.requestedLimit)}
          endAdornment={<span className={styles.currency}>UAH</span>}
          {...register('requestedLimit')}
        />
        <QuickAmounts
          aria-label={t('credit.application.quick')}
          amounts={QUICK_LIMITS}
          onPick={(amount) => setValue('requestedLimit', String(amount), { shouldValidate: true })}
        />
        <Button type="submit" fullWidth loading={apply.isPending}>
          {t('credit.application.submit')}
        </Button>
      </form>
    </Panel>
  );
}
