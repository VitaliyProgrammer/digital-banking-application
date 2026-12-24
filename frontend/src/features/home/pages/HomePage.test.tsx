import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch } from '@/test/fetchMock';
import { CARDS, homeAnswer, SPENDING } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';

const EMPTY_PAGE = { content: [], page: 0, size: 6, totalElements: 0, totalPages: 0 };

function mockHomeBank() {
  return mockFetch(
    ({ url }) => (url === '/users/me' ? json(TEST_USER) : undefined),
    ({ url }) => {
      const answer = homeAnswer(url);
      return answer === undefined ? undefined : json(answer);
    },
  );
}

describe('HomePage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-17T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the growing bars of the logo until the main card is loaded', async () => {
    mockHomeBank();
    renderApp('/', { loggedIn: true });

    expect(screen.getByRole('status', { name: 'Завантаження…' })).toBeInTheDocument();
    expect(await screen.findByText('Універсальна картка · гривня')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Завантаження…' })).not.toBeInTheDocument();
  });

  it('shows the own money and how much is available with the credit limit', async () => {
    mockHomeBank();
    renderApp('/', { loggedIn: true });

    expect(await screen.findByText('Універсальна картка · гривня')).toBeInTheDocument();
    expect(screen.getByText(`68 215,30 ₴`)).toBeInTheDocument();
    expect(
      screen.getByText(`Витрати з ліміту в листопаді без відсотків до 31 грудня.`, { exact: false }),
    ).toBeInTheDocument();
  });

  it('embosses the transliterated name and never shows the full card number until the card is turned', async () => {
    const fetchMock = mockHomeBank();
    renderApp('/', { loggedIn: true });

    expect(await screen.findByText('IVAN PETRENKO')).toBeInTheDocument();
    expect(screen.getByText('•••• •••• •••• 2048')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/details'))).toBe(false);
  });

  it('splits the month by category, largest first, with shares that come from the bank', async () => {
    mockHomeBank();
    renderApp('/', { loggedIn: true });

    const legend = await screen.findByText('Перекази людям');
    const rows = within(legend.closest('ul') as HTMLElement).getAllByRole('listitem');

    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveTextContent(`Перекази людям44%4 500,00 ₴`);
    expect(
      // An accessible name keeps the non-breaking spaces of the amount, which \s matches.
      screen.getByRole('img', { name: /^Куди пішли гроші: Листопад 2026, усього 10\s230,00\s₴$/ }),
    ).toBeInTheDocument();
  });

  it('lists the latest operations with the balance after each one', async () => {
    mockHomeBank();
    renderApp('/', { loggedIn: true });

    expect(await screen.findByText('Мобільний Один, 380671234567')).toBeInTheDocument();
    expect(screen.getByText(`−250,00 ₴`)).toBeInTheDocument();
    expect(screen.getByText(`залишок 48 215,30 ₴`)).toBeInTheDocument();
  });

  it('shows the savings jar, the cashback with its limit and the bank rates', async () => {
    mockHomeBank();
    renderApp('/', { loggedIn: true });

    expect(await screen.findByText('12% річних')).toBeInTheDocument();
    expect(screen.getByText(`+96,79 ₴`)).toBeInTheDocument();
    expect(screen.getByText(`з 500 ₴ ліміту`)).toBeInTheDocument();
    expect(screen.getByText('Комуналка 1%')).toBeInTheDocument();
    expect(screen.getByText('41,35')).toBeInTheDocument();
  });

  it('switches the whole screen to another card and shows only its spending', async () => {
    const dollarCard = {
      ...CARDS[0],
      id: 'card-2',
      accountId: 'acc-usd',
      type: 'VIRTUAL',
      maskedNumber: '**** **** **** 7710',
    };
    const asked: string[] = [];
    mockFetch(
      ({ url }) => (url === '/users/me' ? json(TEST_USER) : undefined),
      ({ url }) => (url === '/cards' ? json([...CARDS, dollarCard]) : undefined),
      ({ url }) => (url.startsWith('/accounts/acc-usd/transactions') ? json(EMPTY_PAGE) : undefined),
      ({ url }) => {
        if (!url.startsWith('/payments/spending') || !url.includes('cardId=card-2')) {
          return undefined;
        }
        asked.push(url);
        return json({
          ...SPENDING,
          currency: 'USD',
          total: 120,
          categories: [{ category: 'TRANSFERS', amount: 120 }],
        });
      },
      ({ url }) => {
        const answer = homeAnswer(url);
        return answer === undefined ? undefined : json(answer);
      },
    );
    renderApp('/', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Віртуальна картка •• 7710' }));

    expect(await screen.findByText('Віртуальна картка · долар', { exact: false })).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: /усього \$\s120,00$/ })).toBeInTheDocument();
    expect(asked[0]).toBe('/payments/spending?from=2026-11-01&to=2026-11-30&cardId=card-2');
    expect(await screen.findByText('Операцій поки немає')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: 'Усі витрати' }));

    expect(await screen.findByRole('img', { name: /усього 10\s230,00\s₴$/ })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Віртуальна картка •• 7710', pressed: true }),
    ).toBeInTheDocument();
  });
});
