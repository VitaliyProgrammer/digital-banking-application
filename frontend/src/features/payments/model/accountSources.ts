import type { TFunction } from 'i18next';
import type { Account } from '@/features/accounts/api/accountsApi';
import { cardOfAccount, everydayAccounts } from '@/features/accounts/model/clientAccounts';
import type { Card } from '@/features/cards/api/cardsApi';
import { shortIban } from '@/shared/lib/iban';
import type { TransferSource } from '../ui/SourcePicker';

/** The working everyday accounts. By IBAN only the client's own money leaves, so a credit limit is not counted. */
export function accountSources(accounts: Account[], cards: Card[], t: TFunction): TransferSource[] {
  return everydayAccounts(accounts, cards)
    .filter((account) => account.status === 'ACTIVE')
    .map((account) => {
      const card = cardOfAccount(cards, account.id);
      return {
        id: account.id,
        accountId: account.id,
        card,
        // Without the card's number: its place under the card is taken by the IBAN.
        name: card ? t(`cards.types.${card.type}`) : t(`accounts.names.${account.currency}`),
        number: shortIban(account.number),
        currency: account.currency,
        balance: account.balance,
        spendable: account.balance,
      };
    });
}

/** The same accounts, known by the numbers of their cards and not by the IBAN. */
export function accountCardSources(accounts: Account[], cards: Card[], t: TFunction): TransferSource[] {
  return accountSources(accounts, cards, t).map((source) =>
    source.card ? { ...source, number: `•• ${source.card.maskedNumber.slice(-4)}` } : source,
  );
}
