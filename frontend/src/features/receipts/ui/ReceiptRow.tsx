import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { useRequestErrorText } from '@/shared/lib/forms';
import { formatTime } from '@/shared/lib/kyivTime';
import { formatMoney, formatSignedMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { DownloadIcon, EyeIcon } from '@/shared/ui/icons';
import type { PaymentType, Receipt } from '../api/receiptsApi';
import { useReceiptDownload } from '../model/queries';
import { useReceiptTitle } from '../model/useReceiptTitle';
import { ReceiptIcon } from './ReceiptIcon';
import styles from './ReceiptRow.module.css';

/** Money between the client's own accounts neither came nor left, so it has no sign. */
const SIGNS: Partial<Record<PaymentType, 1 | -1>> = {
  TOP_UP: 1,
  TRANSFER: -1,
  CARD_TRANSFER: -1,
  BILL_PAYMENT: -1,
  TAX_PAYMENT: -1,
};

interface ReceiptRowProps {
  receipt: Receipt;
  onView: () => void;
}

export function ReceiptRow({ receipt, onView }: ReceiptRowProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const requestErrorText = useRequestErrorText();
  const download = useReceiptDownload(receipt.paymentId);
  const title = useReceiptTitle()(receipt);
  const { type, amount, currency, services, description } = receipt;
  const sign = SIGNS[type];
  const details =
    services.length > 1
      ? services.map((service) => t(`payments.categories.${service}`)).join(', ')
      : description !== title && description;

  return (
    <li className={styles.row} aria-label={title}>
      <ReceiptIcon receipt={receipt} />
      <span className={styles.text}>
        <span className={styles.name}>{title}</span>
        <span className={styles.meta}>
          {[formatTime(new Date(receipt.completedAt), language), details].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className={cn(styles.amount, sign === 1 && styles.incoming)}>
        {sign
          ? formatSignedMoney(sign * amount, currency, language)
          : formatMoney(amount, currency, language)}
      </span>
      <span className={styles.actions}>
        <Button variant="ghost" onClick={onView}>
          <EyeIcon />
          {t('receipts.view')}
        </Button>
        <Button variant="ghost" loading={download.isPending} onClick={() => download.mutate()}>
          <DownloadIcon />
          {t('receipts.save')}
        </Button>
      </span>
      {download.isError && (
        <div className={styles.error}>
          <FormAlert tone="error">{requestErrorText(download.error)}</FormAlert>
        </div>
      )}
    </li>
  );
}
