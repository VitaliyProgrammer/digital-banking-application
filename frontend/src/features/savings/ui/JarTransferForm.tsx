import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { SavingsDirection } from '@/features/payments/api/paymentsApi';
import type { TransferSource } from '@/features/payments/ui/SourcePicker';
import { ApiError } from '@/shared/api/ApiError';
import { currentLanguage } from '@/shared/i18n/i18n';
import { useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button/Button';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { QuickAmounts } from '@/shared/ui/QuickAmounts/QuickAmounts';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import { SelectField } from '@/shared/ui/SelectField/SelectField';
import { TextField } from '@/shared/ui/TextField/TextField';
import type { SavingsJar } from '../api/savingsApi';
import { jarTransferSchema, type JarTransferInput, type JarTransferOutput } from '../model/jarTransferSchema';
import { useJarTransfer } from '../model/queries';
import styles from './JarPanels.module.css';

const QUICK_DEPOSITS = [500, 1000, 5000];
const QUICK_WITHDRAWALS = [500, 1000];

type Outcome = { tone: 'success' | 'error'; text: string } | null;

interface JarTransferFormProps {
  jar: SavingsJar;
  /** The client's accounts in the currency of the jar: the money comes from one and goes back to one. */
  accounts: TransferSource[];
  /** The money has moved. */
  onDone: () => void;
}

export function JarTransferForm({ jar, accounts, onDone }: JarTransferFormProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const fieldErrorText = useFieldErrorText();
  const requestErrorText = useRequestErrorText();
  const transfer = useJarTransfer();
  const [direction, setDirection] = useState<SavingsDirection>('deposits');
  const [accountId, setAccountId] = useState<string | null>(null);
  const account = accounts.find(({ id }) => id === accountId) ?? accounts[0];
  const [outcome, setOutcome] = useState<Outcome>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    reset,
    formState: { errors },
  } = useForm<JarTransferInput, unknown, JarTransferOutput>({
    resolver: zodResolver(jarTransferSchema),
    defaultValues: { amount: '' },
  });

  if (!account) {
    return (
      <Panel className={styles.panel}>
        <PanelTitle>{t('savings.transfer.title')}</PanelTitle>
        <PanelMessage>{t('savings.transfer.noAccount')}</PanelMessage>
        <ButtonLink variant="soft" to={`/accounts?currency=${jar.currency}`}>
          {t('savings.transfer.toAccounts')}
        </ButtonLink>
      </Panel>
    );
  }

  const available = direction === 'deposits' ? account.balance : jar.balance;

  const pick = (amount: number) => {
    setOutcome(null);
    setValue('amount', String(amount).replace('.', ','), { shouldValidate: true });
  };

  const onSubmit = ({ amount }: JarTransferOutput) => {
    setOutcome(null);
    transfer.mutate(
      { savingsId: jar.id, direction, accountId: account.id, amount },
      {
        onSuccess: (payment) => {
          const moved = formatMoney(payment.amount, payment.currency, language);
          setOutcome({ tone: 'success', text: t(`savings.transfer.done.${direction}`, { amount: moved }) });
          reset();
          onDone();
        },
        onError: (error) => {
          if (error instanceof ApiError && error.code === 'insufficient-funds') {
            setError('amount', { type: 'server', message: error.message });
          } else {
            setOutcome({ tone: 'error', text: requestErrorText(error) });
          }
        },
      },
    );
  };

  return (
    <Panel className={styles.panel}>
      <div>
        <PanelTitle>{t('savings.transfer.title')}</PanelTitle>
        <p className={styles.subtitle}>{t('savings.transfer.subtitle')}</p>
      </div>

      <SegmentedControl
        name="direction"
        aria-label={t('savings.transfer.direction')}
        segments={[
          { value: 'deposits', label: t('savings.transfer.directions.deposits') },
          { value: 'withdrawals', label: t('savings.transfer.directions.withdrawals') },
        ]}
        value={direction}
        onChange={(next) => {
          setDirection(next);
          setOutcome(null);
          clearErrors();
        }}
      />

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        {outcome && <FormAlert tone={outcome.tone}>{outcome.text}</FormAlert>}

        {accounts.length > 1 && (
          <SelectField
            label={t(`savings.transfer.account.${direction}`)}
            options={accounts.map(({ id, name, balance, currency }) => ({
              value: id,
              label: name,
              hint: formatMoney(balance, currency, language),
            }))}
            value={account.id}
            onChange={(id) => {
              setAccountId(id);
              setOutcome(null);
              clearErrors();
            }}
          />
        )}

        <p className={styles.source}>
          <span>{t(`savings.transfer.available.${direction}`)}</span>
          <strong>{formatMoney(available, jar.currency, language)}</strong>
        </p>

        <TextField
          label={t('savings.transfer.amount')}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          error={fieldErrorText(errors.amount)}
          endAdornment={<span className={styles.currency}>{jar.currency}</span>}
          {...register('amount', { onChange: () => setOutcome(null) })}
        />

        <QuickAmounts
          aria-label={t('savings.transfer.quick')}
          amounts={direction === 'deposits' ? QUICK_DEPOSITS : QUICK_WITHDRAWALS}
          onPick={pick}
          all={
            direction === 'withdrawals' && jar.balance > 0
              ? { label: t('savings.transfer.all'), amount: jar.balance }
              : undefined
          }
        />

        <Button type="submit" fullWidth loading={transfer.isPending}>
          {t(`savings.transfer.submit.${direction}`)}
        </Button>
      </form>
    </Panel>
  );
}
