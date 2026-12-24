import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useRequestErrorText } from '@/shared/lib/forms';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { CrossIcon } from '@/shared/ui/icons';
import type { Receipt } from '../api/receiptsApi';
import { useReceiptFile } from '../model/queries';
import { useReceiptTitle } from '../model/useReceiptTitle';
import { ReceiptActions } from './ReceiptActions';
import { ReceiptPaper } from './ReceiptPaper';
import styles from './ReceiptViewer.module.css';

interface ReceiptViewerProps {
  receipt: Receipt;
  onClose: () => void;
}

/** The receipt over the page, exactly as it is downloaded. */
export function ReceiptViewer({ receipt, onClose }: ReceiptViewerProps) {
  const { t } = useTranslation();
  const requestErrorText = useRequestErrorText();
  const dialog = useRef<HTMLDialogElement>(null);
  const file = useReceiptFile(receipt.paymentId);
  const title = useReceiptTitle()(receipt);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        // The dialog itself is hit only outside its content, on the dimmed page.
        if (event.target === dialog.current) {
          dialog.current.close();
        }
      }}
    >
      <div className={styles.content}>
        <div className={styles.head}>
          <h2 className={styles.title}>{title}</h2>
          <button
            type="button"
            className={styles.close}
            aria-label={t('receipts.close')}
            onClick={() => dialog.current?.close()}
          >
            <CrossIcon size={18} />
          </button>
        </div>

        {file.isError ? (
          <FormAlert tone="error">{requestErrorText(file.error)}</FormAlert>
        ) : (
          <ReceiptPaper content={file.data?.content} />
        )}

        <ReceiptActions paymentId={receipt.paymentId} inHistory />
      </div>
    </dialog>
  );
}
