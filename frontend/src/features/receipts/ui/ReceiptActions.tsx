import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useRequestErrorText } from '@/shared/lib/forms';
import { saveFile } from '@/shared/lib/saveFile';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { receiptsApi } from '../api/receiptsApi';
import styles from './ReceiptActions.module.css';

/** The PDF receipt of a completed payment: to the downloads or to the client's email. */
export function ReceiptActions({ paymentId }: { paymentId: string }) {
  const { t } = useTranslation();
  const requestErrorText = useRequestErrorText();
  const download = useMutation({
    mutationFn: () => receiptsApi.download(paymentId),
    onSuccess: ({ content, fileName }) => saveFile(content, fileName),
  });
  const email = useMutation({ mutationFn: () => receiptsApi.sendByEmail(paymentId) });
  const error = download.error ?? email.error;

  return (
    <div className={styles.receipt}>
      <div className={styles.buttons}>
        <Button variant="ghost" loading={download.isPending} onClick={() => download.mutate()}>
          {t('receipts.download')}
        </Button>
        <Button
          variant="ghost"
          loading={email.isPending}
          disabled={email.isSuccess}
          onClick={() => email.mutate()}
        >
          {t('receipts.email')}
        </Button>
      </div>
      {error && <FormAlert tone="error">{requestErrorText(error)}</FormAlert>}
      {email.isSuccess && <FormAlert tone="success">{t('receipts.emailed')}</FormAlert>}
    </div>
  );
}
