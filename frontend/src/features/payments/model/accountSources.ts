import type { TFunction } from 'i18next';
import type { Account } from '@/features/accounts/api/accountsApi';
import { cardOfAccount, everydayAccounts } from '@/features/accounts/model/clientAccounts';
import type { Card } from '@/features/cards/api/cardsApi';
import { shortIban } from '@/shared/lib/iban';
import type { TransferSource } from '../ui/SourcePicker';

/** The working everyday accounts. By IBAN only the client's own money leaves, so a credit limit is not counted. */
export function accountSources(accounts: Account[], cards: Card[], t: TFunction): TransferSource[] {
  return everydayAccounts(accounts)
    .filter((account) => account.status === 'ACTIVE')
    .map((account) => {
      const card = cardOfAccount(cards, account.id);
      return {
        id: account.id,
        accountId: account.id,
        // Without the card's number: its place on the tile is taken by the IBAN, and a type is never repeated in a currency.
        name: card ? t(`cards.types.${card.type}`) : t(`accounts.names.${account.currency}`),
        number: shortIban(account.number),
        currency: account.currency,
        balance: account.balance,
        spendable: account.balance,
      };
    });
}

/** The same accounts drawn as the cards they belong to, the way the payments page shows them. */
export function accountCardSources(accounts: Account[], cards: Card[], t: TFunction): TransferSource[] {
  return accountSources(accounts, cards, t).map((source) => {
    const card = cardOfAccount(cards, source.accountId);
    return card ? { ...source, cardType: card.type, number: `•• ${card.maskedNumber.slice(-4)}` } : source;
  });
}
