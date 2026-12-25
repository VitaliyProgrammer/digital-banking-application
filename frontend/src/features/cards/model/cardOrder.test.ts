import type { Account } from '@/features/accounts/api/accountsApi';
import { everydayAccounts } from '@/features/accounts/model/clientAccounts';
import type { Card, CardType } from '../api/cardsApi';
import { universalFirst } from './cardOrder';

const card = (id: string, type: CardType) => ({ id, accountId: `acc-${id}`, type, status: 'ACTIVE' }) as Card;
const account = (id: string, currency: 'UAH' | 'USD') => ({ id, currency, type: 'CLIENT' }) as Account;

// As the bank sends them, by date: the universal card was issued last.
const CARDS = [card('virtual', 'VIRTUAL'), card('payroll', 'PAYROLL'), card('universal', 'UNIVERSAL')];

describe('the main card first', () => {
  it('puts the universal card first and keeps the order of the others', () => {
    expect(universalFirst(CARDS).map(({ id }) => id)).toEqual(['universal', 'virtual', 'payroll']);
  });

  it('puts the account of the universal card first within its currency', () => {
    const accounts = [
      account('acc-virtual', 'USD'),
      account('acc-universal', 'USD'),
      account('acc-payroll', 'UAH'),
    ];

    expect(everydayAccounts(accounts, CARDS).map(({ id }) => id)).toEqual([
      'acc-payroll',
      'acc-universal',
      'acc-virtual',
    ]);
  });
});
