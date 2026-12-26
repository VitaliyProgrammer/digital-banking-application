import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { ACCOUNTS, CARDS, PAYROLL_ACCOUNT, PAYROLL_CARD, SAVINGS } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';

const [JAR] = SAVINGS;
const EMPTY_PAGE = { content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 };

/** The layout, the accounts and an empty statement: the same for every test here. */
function bankAnswer(url: string) {
  if (url === '/users/me') {
    return json(TEST_USER);
  }
  if (url === '/notifications/unread-count') {
    return json({ unread: 0 });
  }
  if (url === '/cards') {
    return json([...CARDS, PAYROLL_CARD]);
  }
  if (url === '/savings/rates') {
    return json({ UAH: 12, USD: 2, EUR: 1.5 });
  }
  if (url === '/accounts') {
    return json(ACCOUNTS);
  }
  return url.includes('/transactions') ? json(EMPTY_PAGE) : undefined;
}

describe('SavingsPage', () => {
  it('shows the jar with its rate and interest, and offers the other currencies', async () => {
    mockFetch(
      ({ url }) => bankAnswer(url),
      ({ url }) => (url === '/savings' ? json(SAVINGS) : undefined),
    );
    renderApp('/savings', { loggedIn: true });

    const jar = await screen.findByRole('button', { name: /Банка у гривні/, pressed: true });
    expect(jar).toHaveTextContent(/18\s400,00\s₴/);
    expect(jar).toHaveTextContent('12% річних');
    expect(jar).toHaveTextContent(/\+96,79\s₴ нараховано/);
    expect(screen.getAllByText('Ще не відкрито')).toHaveLength(2);
    // The rates of the jars that are not opened yet.
    expect(await screen.findByText('2% річних')).toBeInTheDocument();
    expect(screen.getByText('1,5% річних')).toBeInTheDocument();
  });

  it('puts money in once even when the answer is lost, and shows the new balance', async () => {
    const keys: (string | null)[] = [];
    let balance = 18400;
    mockFetch(
      ({ url }) => bankAnswer(url),
      ({ url }) => (url === '/savings' ? json([{ ...JAR, balance }]) : undefined),
      ({ url, method, body, headers }) => {
        if (url !== '/savings/jar-1/deposits' || method !== 'POST') {
          return undefined;
        }
        expect(body).toEqual({ accountId: 'acc-uah', amount: 1000 });
        keys.push(headers.get('Idempotency-Key'));
        if (keys.length === 1) {
          throw new TypeError('Failed to fetch');
        }
        balance = 19400;
        return json({ id: 'p1', status: 'COMPLETED', currency: 'UAH', amount: 1000 }, 201);
      },
    );
    renderApp('/savings', { loggedIn: true });

    await userEvent.type(await screen.findByLabelText('Сума'), '1000');
    await userEvent.click(screen.getByRole('button', { name: 'Покласти у банку' }));
    expect(await screen.findByText(/Немає зв'язку з банком/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Покласти у банку' }));

    expect(await screen.findByText(/^1\s000,00\s₴ уже у банці$/)).toBeInTheDocument();
    // The amount in the tile counts up to the new balance.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Банка у гривні/ })).toHaveTextContent(/19\s400,00\s₴/),
    );
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
  });

  it('takes out the whole balance to the kopiyka', async () => {
    let sent: unknown;
    mockFetch(
      ({ url }) => bankAnswer(url),
      ({ url }) => (url === '/savings' ? json([{ ...JAR, balance: 18400.57 }]) : undefined),
      ({ url, body }) => {
        if (url !== '/savings/jar-1/withdrawals') {
          return undefined;
        }
        sent = body;
        return json({ id: 'p1', status: 'COMPLETED', currency: 'UAH', amount: 18400.57 }, 201);
      },
    );
    renderApp('/savings', { loggedIn: true });

    await userEvent.click(await screen.findByRole('radio', { name: 'Зняти' }));
    await userEvent.click(screen.getByRole('button', { name: 'Усе' }));
    await userEvent.click(screen.getByRole('button', { name: 'Зняти на рахунок' }));

    expect(await screen.findByText(/^18\s400,57\s₴ уже на рахунку$/)).toBeInTheDocument();
    expect(sent).toEqual({ accountId: 'acc-uah', amount: 18400.57 });
  });

  it('takes the money from the card the client chooses', async () => {
    let sent: unknown;
    mockFetch(
      ({ url }) => (url === '/accounts' ? json([...ACCOUNTS, PAYROLL_ACCOUNT]) : undefined),
      ({ url }) => bankAnswer(url),
      ({ url }) => (url === '/savings' ? json(SAVINGS) : undefined),
      ({ url, body }) => {
        if (url !== '/savings/jar-1/deposits') {
          return undefined;
        }
        sent = body;
        return json({ id: 'p1', status: 'COMPLETED', currency: 'UAH', amount: 500 }, 201);
      },
    );
    renderApp('/savings', { loggedIn: true });

    await userEvent.click(await screen.findByRole('combobox', { name: 'Звідки' }));
    await userEvent.click(screen.getByRole('option', { name: /Зарплатна картка/ }));
    expect(screen.getByText(/^9\s100,00\s₴$/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Сума'), '500');
    await userEvent.click(screen.getByRole('button', { name: 'Покласти у банку' }));

    expect(await screen.findByText(/уже у банці/)).toBeInTheDocument();
    expect(sent).toEqual({ accountId: 'acc-payroll', amount: 500 });
  });

  it('puts the refusal of the bank under the amount when there is not enough money', async () => {
    mockFetch(
      ({ url }) => bankAnswer(url),
      ({ url }) => (url === '/savings' ? json(SAVINGS) : undefined),
      ({ url }) =>
        url === '/savings/jar-1/deposits'
          ? problem(422, 'insufficient-funds', 'Недостатньо коштів на рахунку')
          : undefined,
    );
    renderApp('/savings', { loggedIn: true });

    const amount = await screen.findByLabelText('Сума');
    await userEvent.type(amount, '900000');
    await userEvent.click(screen.getByRole('button', { name: 'Покласти у банку' }));

    expect(await screen.findByText('Недостатньо коштів на рахунку')).toBeInTheDocument();
    expect(amount).toBeInvalid();
  });

  it('opens the first jar and switches to it', async () => {
    const dollars = { ...JAR, id: 'jar-2', currency: 'USD', balance: 0, annualRate: 2, accruedInterest: 0 };
    let opened = false;
    mockFetch(
      ({ url }) => bankAnswer(url),
      ({ url, method, body }) => {
        if (url === '/savings' && method === 'POST') {
          expect(body).toEqual({ currency: 'USD' });
          opened = true;
          return json(dollars, 201);
        }
        return url === '/savings' ? json(opened ? [dollars] : []) : undefined;
      },
    );
    renderApp('/savings', { loggedIn: true });

    expect(await screen.findByText(/Відкрийте першу банку/)).toBeInTheDocument();
    const tile = within(screen.getByRole('list', { name: 'Ваші банки накопичення' })).getAllByRole(
      'listitem',
    )[1];
    await userEvent.click(within(tile as HTMLElement).getByRole('button', { name: 'Відкрити' }));

    expect(await screen.findByRole('button', { name: /Банка у доларах/, pressed: true })).toBeInTheDocument();
  });
});
