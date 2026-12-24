import type { TFunction } from 'i18next';
import type { Account } from '@/features/accounts/api/accountsApi';
import type { Card } from '@/features/cards/api/cardsApi';
import type { TransferSource } from '../ui/SourcePicker';

/** Only a working card pays; a card payment may also spend the credit limit of its account. */
export function cardSources(cards: Card[], accounts: Account[], t: TFunction): TransferSource[] {
  return cards.flatMap((card) => {
    const account = accounts.find((item) => item.id === card.accountId);
    if (card.status !== 'ACTIVE' || !account) {
      return [];
    }
    return [
      {
        id: card.id,
        accountId: account.id,
        cardType: card.type,
        name: t(`cards.types.${card.type}`),
        number: `•• ${card.maskedNumber.slice(-4)}`,
        currency: account.currency,
        balance: account.balance,
        spendable: account.balance + (account.creditLimit ?? 0),
      },
    ];
  });
}
