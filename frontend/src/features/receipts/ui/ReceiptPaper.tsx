import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { drawPdf } from '../lib/drawPdf';
import styles from './ReceiptPaper.module.css';

/** The receipt itself, the same page as in the downloaded file. Undefined while the file is on its way. */
export function ReceiptPaper({ content }: { content: Blob | undefined }) {
  const { t } = useTranslation();
  const paper = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'drawing' | 'drawn' | 'failed'>('drawing');

  useEffect(() => {
    if (!content) {
      return;
    }
    let closed = false;
    drawPdf(content).then(
      (page) => {
        if (!closed) {
          paper.current?.replaceChildren(page);
          setState('drawn');
        }
      },
      () => {
        if (!closed) {
          setState('failed');
        }
      },
    );
    return () => {
      closed = true;
    };
  }, [content]);

  if (state === 'failed') {
    return <FormAlert tone="error">{t('receipts.cannotShow')}</FormAlert>;
  }

  return (
    <div className={styles.desk} tabIndex={0} role="region" aria-label={t('receipts.document')}>
      {state === 'drawing' && <BrandLoader area="section" />}
      <div ref={paper} className={styles.paper} />
    </div>
  );
}
