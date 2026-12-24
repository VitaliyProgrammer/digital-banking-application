import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useRequestErrorText } from '@/shared/lib/forms';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { receiptsApi } from '../api/receiptsApi';
import { useReceiptDownload } from '../model/queries';
import styles from './ReceiptActions.module.css';

interface ReceiptActionsProps {
  paymentId: string;
  /** Opened from the history itself, so there is no need to point to it. */
  inHistory?: boolean;
}

/** The PDF receipt of a completed payment: to the downloads or to the client's email. */
export function ReceiptActions({ paymentId, inHistory = false }: ReceiptActionsProps) {
  const { t } = useTranslation();
  const requestErrorText = useRequestErrorText();
  const download = useReceiptDownload(paymentId);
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
      {!inHistory && (
        <p className={styles.kept}>
          {t('receipts.kept')} <Link to="/receipts">{t('nav.receipts')}</Link>
        </p>
      )}
      {error && <FormAlert tone="error">{requestErrorText(error)}</FormAlert>}
      {email.isSuccess && <FormAlert tone="success">{t('receipts.emailed')}</FormAlert>}
    </div>
  );
}
