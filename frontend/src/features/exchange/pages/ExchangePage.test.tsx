import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { ACCOUNTS, CARDS, PAYROLL_ACCOUNT, PAYROLL_CARD, RATES } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';

/** A fake bank that prices dollars at 41.35 and remembers what it was asked. */
function mockExchangeBank({
  accounts = ACCOUNTS,
  cards = [],
  refuseWith,
}: { accounts?: unknown; cards?: unknown; refuseWith?: Response } = {}) {
  const quoted: unknown[] = [];
  const accepted: { body: unknown; key: string | null }[] = [];

  mockFetch(({ url, method, body, headers }) => {
    if (url === '/users/me') return json(TEST_USER);
    if (url === '/notifications/unread-count') return json({ unread: 0 });
    if (url === '/accounts') return json(accounts);
    if (url === '/cards') return json(cards);
    if (url === '/exchange-rates') return json(RATES);
    if (method === 'POST' && url === '/exchange/quotes') {
      quoted.push(body);
      const { amount } = body as { amount: number };
      return json(
        {
          id: `quote-${quoted.length}`,
          fromCurrency: 'USD',
          toCurrency: 'UAH',
          sellAmount: amount,
          buyAmount: amount * 41.35,
          rate: 41.35,
          expiresAt: '2026-11-17T12:00:30Z',
        },
        201,
      );
    }
    if (method === 'POST' && url === '/exchange') {
      accepted.push({ body, key: headers.get('Idempotency-Key') });
      return (
        refuseWith ?? json({ id: 'pay-1', status: 'COMPLETED', currency: 'USD', amount: 100, fee: 0 }, 201)
      );
    }
    return undefined;
  });

  return { quoted, accepted };
}

async function askPriceOf(amount: string) {
  await userEvent.click(await screen.findByRole('radio', { name: /Доларовий рахунок.*UA21/ }));
  await userEvent.type(screen.getByLabelText('Скільки віддаєте'), amount);
  await userEvent.click(screen.getByRole('button', { name: 'Дізнатися суму' }));
}

describe('ExchangePage', () => {
  it('shows the bank’s price first and exchanges only after the client agrees', async () => {
    const bank = mockExchangeBank();
    renderApp('/exchange', { loggedIn: true });

    await askPriceOf('100');

    expect(await screen.findByText(/^4\s135,00\s₴$/)).toBeInTheDocument();
    expect(screen.getByText(/^1\sUSD = 41,35\sUAH$/)).toBeInTheDocument();
    expect(bank.quoted).toEqual([{ fromAccountId: 'acc-usd', toAccountId: 'acc-uah', amount: 100 }]);
    expect(bank.accepted).toHaveLength(0);

    await userEvent.click(screen.getByRole('button', { name: 'Обміняти' }));

    expect(await screen.findByText('Обмін виконано')).toBeInTheDocument();
    expect(bank.accepted[0]?.body).toEqual({ quoteId: 'quote-1' });
    expect(bank.accepted[0]?.key).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('asks which card to put the bought money on when there are several', async () => {
    const bank = mockExchangeBank({
      accounts: [...ACCOUNTS, PAYROLL_ACCOUNT],
      cards: [...CARDS, PAYROLL_CARD],
    });
    renderApp('/exchange', { loggedIn: true });

    await userEvent.click(await screen.findByRole('radio', { name: /Доларовий рахунок/ }));
    const to = within(screen.getByRole('group', { name: 'Куди зарахувати' }));
    expect(to.getByRole('radio', { name: /Універсальна картка.*2048/ })).toBeChecked();
    await userEvent.click(to.getByRole('radio', { name: /Зарплатна картка.*1204/ }));
    await userEvent.type(screen.getByLabelText('Скільки віддаєте'), '100');
    await userEvent.click(screen.getByRole('button', { name: 'Дізнатися суму' }));

    await screen.findByRole('button', { name: 'Обміняти' });
    expect(bank.quoted).toEqual([{ fromAccountId: 'acc-usd', toAccountId: 'acc-payroll', amount: 100 }]);
  });

  it('drops the price when the amount changes', async () => {
    mockExchangeBank();
    renderApp('/exchange', { loggedIn: true });

    await askPriceOf('100');
    await screen.findByRole('button', { name: 'Обміняти' });
    await userEvent.type(screen.getByLabelText('Скільки віддаєте'), '5');

    expect(screen.queryByRole('button', { name: 'Обміняти' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Дізнатися суму' })).toBeInTheDocument();
  });

  it('asks for a new price when the bank says the old one expired', async () => {
    mockExchangeBank({
      refuseWith: problem(409, 'exchange-quote-expired', 'Час котирування минув. Отримайте нове'),
    });
    renderApp('/exchange', { loggedIn: true });

    await askPriceOf('100');
    await userEvent.click(await screen.findByRole('button', { name: 'Обміняти' }));

    expect(await screen.findByText('Час котирування минув. Отримайте нове')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Дізнатися суму' })).toBeInTheDocument();
  });

  it('does not ask for a price of more than there is', async () => {
    const bank = mockExchangeBank();
    renderApp('/exchange', { loggedIn: true });

    await askPriceOf('5000');

    expect(await screen.findByText(/^Недостатньо коштів: доступно \$\s1\s240,00$/)).toBeInTheDocument();
    expect(bank.quoted).toHaveLength(0);
  });

  it('offers to open a second account when there is nothing to exchange with', async () => {
    mockExchangeBank({ accounts: ACCOUNTS.slice(0, 1) });
    renderApp('/exchange', { loggedIn: true });

    expect(await screen.findByRole('link', { name: 'Відкрити валютний рахунок' })).toHaveAttribute(
      'href',
      '/accounts',
    );
  });
});
