import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth/model/AuthContext';
import { CardPicture } from '@/features/cards/ui/CardPicture';
import { applyFieldErrors, useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { Button } from '@/shared/ui/Button/Button';
import { Checkbox } from '@/shared/ui/Checkbox/Checkbox';
import { DateField } from '@/shared/ui/DateField/DateField';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import { TextField } from '@/shared/ui/TextField/TextField';
import type { TaxGroup } from '../api/businessApi';
import { businessSchema, type BusinessFormInput, type BusinessFormOutput } from '../model/businessSchema';
import { useOpenBusiness } from '../model/queries';
import styles from './OpenBusinessForm.module.css';

const TAX_GROUPS: readonly TaxGroup[] = ['GROUP_1', 'GROUP_2', 'GROUP_3'];

/** What the client registered with; one press opens the account, the tax jar and the card. */
export function OpenBusinessForm() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const fieldErrorText = useFieldErrorText();
  const requestErrorText = useRequestErrorText();
  const openBusiness = useOpenBusiness();
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors },
  } = useForm<BusinessFormInput, unknown, BusinessFormOutput>({
    resolver: zodResolver(businessSchema),
    defaultValues: {
      // A Ukrainian registration, whatever the language of the screen.
      name: `ФОП ${user.lastName} ${user.firstName}`,
      taxId: '',
      kvedCodes: '',
      taxGroup: 'GROUP_3',
      vatPayer: false,
      registeredOn: '',
    },
  });
  const taxGroup = useWatch({ control, name: 'taxGroup' });

  const onSubmit = (business: BusinessFormOutput) =>
    openBusiness.mutate(business, { onError: (error) => applyFieldErrors(error, setError) });

  return (
    <Panel className={styles.panel}>
      <div className={styles.intro}>
        <CardPicture type="BUSINESS" currency="UAH" number="•••• •••• •••• ••••" />
        <ul className={styles.benefits}>
          <li>{t('business.open.benefits.account')}</li>
          <li>{t('business.open.benefits.jar')}</li>
          <li>{t('business.open.benefits.autoPay')}</li>
        </ul>
      </div>

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <PanelTitle>{t('business.open.title')}</PanelTitle>
          <p className={styles.note}>{t('business.open.subtitle')}</p>
        </div>

        <TextField
          label={t('business.fields.name')}
          autoComplete="off"
          error={fieldErrorText(errors.name)}
          {...register('name')}
        />
        <div className={styles.pair}>
          <TextField
            label={t('business.fields.taxId')}
            inputMode="numeric"
            autoComplete="off"
            maxLength={10}
            hint={t('business.open.taxIdHint')}
            error={fieldErrorText(errors.taxId)}
            {...register('taxId')}
          />
          <Controller
            control={control}
            name="registeredOn"
            render={({ field }) => (
              <DateField
                label={t('business.fields.registeredOn')}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={fieldErrorText(errors.registeredOn)}
                ref={field.ref}
              />
            )}
          />
        </div>
        <TextField
          label={t('business.fields.kved')}
          autoComplete="off"
          placeholder="62.01, 62.02"
          hint={t('business.open.kvedHint')}
          error={fieldErrorText(errors.kvedCodes)}
          {...register('kvedCodes')}
        />

        <div className={styles.group}>
          <span className={styles.label}>{t('business.fields.taxGroup')}</span>
          <SegmentedControl
            name="taxGroup"
            aria-label={t('business.fields.taxGroup')}
            segments={TAX_GROUPS.map((value) => ({ value, label: t(`business.groups.${value}`) }))}
            value={taxGroup}
            onChange={(group) => {
              setValue('taxGroup', group);
              // Only group 3 may pay VAT: the box is hidden for the others and must not stay ticked.
              if (group !== 'GROUP_3') {
                setValue('vatPayer', false);
              }
            }}
          />
          <p className={styles.note}>{t(`business.open.groupNotes.${taxGroup}`)}</p>
          {taxGroup === 'GROUP_3' && (
            <Checkbox label={t('business.fields.vatPayer')} {...register('vatPayer')} />
          )}
        </div>

        {openBusiness.isError && Object.keys(errors).length === 0 && (
          <FormAlert tone="error">{requestErrorText(openBusiness.error)}</FormAlert>
        )}
        <Button type="submit" fullWidth loading={openBusiness.isPending}>
          {t('business.open.submit')}
        </Button>
      </form>
    </Panel>
  );
}
