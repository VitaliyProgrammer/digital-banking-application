import type { TFunction } from 'i18next';
import type { Card } from '@/features/cards/api/cardsApi';
import type { Currency } from '@/shared/lib/money';
import type { Account } from '../api/accountsApi';

/** The order of the accounts page: hryvnia first, as the mockup's currency panel does. */
export const ACCOUNT_CURRENCIES: readonly Currency[] = ['UAH', 'USD', 'EUR'];

export function isCurrency(value: string | null): value is Currency {
  return ACCOUNT_CURRENCIES.some((currency) => currency === value);
}

/**
 * The client's everyday accounts, hryvnia first: one with every card, and maybe some without a card. Savings jars,
 * the business account and the tax jar have their own sections.
 */
export function everydayAccounts(accounts: Account[]): Account[] {
  return ACCOUNT_CURRENCIES.flatMap((currency) =>
    accounts.filter((account) => account.type === 'CLIENT' && account.currency === currency),
  );
}

/** The card that lives on the account; a closed one has left it. */
export function cardOfAccount(cards: Card[], accountId: string): Card | undefined {
  return cards.find((card) => card.accountId === accountId && card.status !== 'CLOSED');
}

/** An account is known by its card, "Зарплатна картка •• 1204"; one without a card, by its currency. */
export function accountName(account: Account, cards: Card[], t: TFunction): string {
  const card = cardOfAccount(cards, account.id);
  return card
    ? `${t(`cards.types.${card.type}`)} ••\u00A0${card.maskedNumber.slice(-4)}`
    : t(`accounts.names.${account.currency}`);
}
