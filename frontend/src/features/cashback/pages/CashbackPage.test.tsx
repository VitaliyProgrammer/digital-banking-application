import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch } from '@/test/fetchMock';
import { CASHBACK } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';

const MOBILE_BILL = {
  paymentId: 'p1',
  category: 'MOBILE',
  paymentAmount: 250,
  rate: 5,
  amount: 12.5,
  earnedAt: '2026-11-17T11:42:00Z',
};

function mockCashback(byPeriod: Record<string, object>) {
  return mockFetch(
    ({ url }) => (url === '/users/me' ? json(TEST_USER) : undefined),
    ({ url }) => (url === '/notifications/unread-count' ? json({ unread: 0 }) : undefined),
    ({ url }) => {
      const answer = byPeriod[url.replace('/cashback?period=', '')];
      return answer && json({ ...CASHBACK, ...answer });
    },
  );
}

describe('CashbackPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-17T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows what the month earned, for which payments, and what may still be earned', async () => {
    mockCashback({ '2026-11': { items: [MOBILE_BILL] } });
    renderApp('/cashback', { loggedIn: true });

    expect(await screen.findByRole('heading', { name: 'Листопад 2026' })).toBeInTheDocument();
    expect(screen.getByText(/^43,30\s₴/).parentElement).toHaveTextContent(/з 500\s₴ ліміту/);
    expect(screen.getByText(/Ще можна заробити 456,70\s₴/)).toBeInTheDocument();
    expect(screen.getByText(/^Виплата 1\sгрудня$/)).toBeInTheDocument();
    expect(screen.getByText(/^5% від 250,00\s₴/)).toBeInTheDocument();
    expect(screen.getByText(/^\+12,50\s₴$/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Наступний місяць' })).toBeDisabled();
  });

  it('goes back a month and says when it was paid', async () => {
    mockCashback({
      '2026-11': {},
      '2026-10': { period: '2026-10', earned: 44.2, remaining: 455.8, paidOut: true },
    });
    const router = renderApp('/cashback', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Попередній місяць' }));

    expect(await screen.findByText(/^Виплачено 1\sлистопада$/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Жовтень 2026' })).toBeInTheDocument();
    expect(screen.queryByText(/Ще можна заробити/)).not.toBeInTheDocument();
    expect(router.state.location.search).toBe('?month=2026-10');
  });

  it('opens the current month when the address asks for a month of the future', async () => {
    mockCashback({ '2026-11': { earned: 500, remaining: 0 } });
    renderApp('/cashback?month=2027-05', { loggedIn: true });

    expect(await screen.findByRole('heading', { name: 'Листопад 2026' })).toBeInTheDocument();
    expect(screen.getByText(/Ліміт цього місяця вичерпано/)).toBeInTheDocument();
  });
});
