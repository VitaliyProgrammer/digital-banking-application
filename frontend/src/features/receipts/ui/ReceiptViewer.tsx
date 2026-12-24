import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useRequestErrorText } from '@/shared/lib/forms';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { CrossIcon } from '@/shared/ui/icons';
import { PanelMessage } from '@/shared/ui/Panel/Panel';
import type { Receipt } from '../api/receiptsApi';
import { useReceiptFile } from '../model/queries';
import { useReceiptTitle } from '../model/useReceiptTitle';
import { ReceiptActions } from './ReceiptActions';
import styles from './ReceiptViewer.module.css';

interface ReceiptViewerProps {
  receipt: Receipt;
  onClose: () => void;
}

/** The receipt over the page, exactly as it is downloaded. Most phones cannot show a PDF inside a page. */
export function ReceiptViewer({ receipt, onClose }: ReceiptViewerProps) {
  const { t } = useTranslation();
  const requestErrorText = useRequestErrorText();
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const file = useReceiptFile(receipt.paymentId);
  const title = useReceiptTitle()(receipt);
  const canShow = navigator.pdfViewerEnabled;
  const content = file.data?.content;

  useEffect(() => dialog.current?.showModal(), []);

  useEffect(() => {
    if (!content || !frame.current) {
      return;
    }
    const url = URL.createObjectURL(content);
    frame.current.src = `${url}#toolbar=0&navpanes=0&view=FitH`;
    return () => URL.revokeObjectURL(url);
  }, [content]);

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

        {file.isError && <FormAlert tone="error">{requestErrorText(file.error)}</FormAlert>}
        {!canShow && <PanelMessage>{t('receipts.cannotShow')}</PanelMessage>}
        {canShow && !file.isError && (
          <div className={styles.paper}>
            {content ? (
              <iframe ref={frame} className={styles.frame} title={t('receipts.document')} />
            ) : (
              <BrandLoader area="section" />
            )}
          </div>
        )}

        <ReceiptActions paymentId={receipt.paymentId} inHistory />
      </div>
    </dialog>
  );
}
