import { useTranslation } from 'react-i18next';
import type { Receipt } from '../api/receiptsApi';

/** "Електроенергія" for one bill, "Комунальні послуги" for several, otherwise the kind of the payment. */
export function useReceiptTitle(): (receipt: Receipt) => string {
  const { t } = useTranslation();
  return ({ type, services }) =>
    services.length === 1 && services[0]
      ? t(`payments.categories.${services[0]}`)
      : t(`receipts.types.${type}`);
}
