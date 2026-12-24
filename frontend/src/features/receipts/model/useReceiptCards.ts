import { useTranslation } from 'react-i18next';
import { useAccounts } from '@/features/accounts/model/queries';
import { useCards } from '@/features/cards/model/queries';

/** The cards to choose receipts by. A closed card is in the list too, after the open ones: its receipts are kept. */
export function useReceiptCards(): { value: string; label: string }[] {
  const { t } = useTranslation();
  const accounts = useAccounts().data;
  const cards = useCards().data;
  if (!accounts || !cards) {
    return [];
  }

  const isClosed = ({ status }: { status: string }) => status === 'CLOSED';
  return [...cards]
    .sort((one, other) => Number(isClosed(one)) - Number(isClosed(other)))
    .map((card) => ({
      value: card.id,
      label: [
        `${t(`cards.types.${card.type}`)} •• ${card.maskedNumber.slice(-4)}`,
        accounts.find(({ id }) => id === card.accountId)?.currency,
        isClosed(card) && t('cards.statuses.CLOSED'),
      ]
        .filter(Boolean)
        .join(' · '),
    }));
}
