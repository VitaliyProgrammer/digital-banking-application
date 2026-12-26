import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { applyFieldErrors, useFieldErrorText, useRequestErrorText } from '@/shared/lib/forms';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import { TextAreaField } from '@/shared/ui/TextAreaField/TextAreaField';
import { TextField } from '@/shared/ui/TextField/TextField';
import { useOpenTicket } from '../model/queries';
import { ticketSchema, type TicketFormValues } from '../model/ticketSchema';
import styles from './NewTicketForm.module.css';

export function NewTicketForm({ onOpened }: { onOpened: (ticketId: string) => void }) {
  const { t } = useTranslation();
  const fieldErrorText = useFieldErrorText();
  const requestErrorText = useRequestErrorText();
  const openTicket = useOpenTicket();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { subject: '', message: '' },
  });

  const onSubmit = (ticket: TicketFormValues) =>
    openTicket.mutate(ticket, {
      onSuccess: (details) => onOpened(details.ticket.id),
      onError: (error) => applyFieldErrors(error, setError),
    });

  return (
    <Panel className={styles.panel}>
      <div>
        <PanelTitle>{t('support.new.title')}</PanelTitle>
        <p className={styles.note}>{t('support.new.subtitle')}</p>
      </div>
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <TextField
          label={t('support.new.subject')}
          placeholder={t('support.new.subjectPlaceholder')}
          autoComplete="off"
          error={fieldErrorText(errors.subject)}
          {...register('subject')}
        />
        <TextAreaField
          label={t('support.new.message')}
          placeholder={t('support.new.messagePlaceholder')}
          hint={t('support.safety')}
          error={fieldErrorText(errors.message)}
          {...register('message')}
        />
        {openTicket.isError && Object.keys(errors).length === 0 && (
          <FormAlert tone="error">{requestErrorText(openTicket.error)}</FormAlert>
        )}
        <Button type="submit" className={styles.submit} loading={openTicket.isPending}>
          {t('support.new.submit')}
        </Button>
      </form>
    </Panel>
  );
}
