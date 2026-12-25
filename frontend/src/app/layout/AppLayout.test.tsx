import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { renderApp, TEST_USER } from '@/test/renderApp';

const NOTIFICATIONS = {
  content: [
    {
      id: 'n1',
      eventType: 'payment.completed',
      title: 'Платіж проведено',
      body: 'Мобільний Один, 250,00 ₴',
      createdAt: '2026-11-18T09:42:00Z',
      readAt: null,
    },
  ],
  page: 0,
  size: 10,
  totalElements: 1,
  totalPages: 1,
};

function mockBank(unread: number) {
  return mockFetch(
    ({ url }) => (url === '/users/me' ? json(TEST_USER) : undefined),
    ({ url }) => (url === '/notifications/unread-count' ? json({ unread }) : undefined),
    ({ url }) => (url.startsWith('/notifications?') ? json(NOTIFICATIONS) : undefined),
    ({ url, method }) =>
      url === '/notifications/read-all' && method === 'POST'
        ? new Response(null, { status: 204 })
        : undefined,
    // The home screen asks for much more; this test is only about the frame around it.
    () => problem(404, 'not-found', 'Not found'),
  );
}

describe('AppLayout', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('greets the client by name until 17:00 in Kyiv', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-18T14:59:00Z'));
    mockBank(0);

    renderApp('/', { loggedIn: true });

    expect(await screen.findByRole('heading', { level: 1, name: 'Добрий день, Іван!' })).toBeInTheDocument();
  });

  it('wishes a good evening from 17:00 in Kyiv', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-18T15:00:00Z'));
    mockBank(0);

    renderApp('/', { loggedIn: true });

    expect(await screen.findByRole('heading', { level: 1, name: 'Добрий вечір, Іван!' })).toBeInTheDocument();
  });

  it('changes the theme from the profile and remembers it', async () => {
    mockBank(0);
    renderApp('/', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Меню профілю' }));
    expect(screen.getByText(/^Клієнт банку з \d{1,2}\s\S+ \d{4}р\.$/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Темна' }));

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('taborovets.theme')).toBe('dark');

    await userEvent.click(screen.getByRole('radio', { name: 'Бронза' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'bronze');
    expect(localStorage.getItem('taborovets.theme')).toBe('bronze');

    await userEvent.click(screen.getByRole('radio', { name: 'Світла' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('sends the link to change the password from the profile', async () => {
    const fetchMock = mockFetch(
      ({ url }) => (url === '/users/me' ? json(TEST_USER) : undefined),
      ({ url }) =>
        url === '/authentication/password-reset' ? new Response(null, { status: 202 }) : undefined,
      () => problem(404, 'not-found', 'Not found'),
    );
    renderApp('/', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Меню профілю' }));
    await userEvent.click(screen.getByRole('button', { name: 'Змінити пароль' }));

    expect(await screen.findByText('Посилання для зміни пароля вже у вашій пошті')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/authentication/password-reset',
      expect.objectContaining({ body: JSON.stringify({ email: TEST_USER.email }) }),
    );
  });

  it('marks the open section in the menu and names it in the header', async () => {
    mockBank(0);

    renderApp('/savings', { loggedIn: true });

    const menu = await screen.findByRole('navigation', { name: 'Головне меню' });
    expect(within(menu).getByRole('link', { name: 'Банки накопичення' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Банки накопичення' })).toBeInTheDocument();
  });

  it('shows the unread count on the bell and marks everything as read', async () => {
    const fetchMock = mockBank(2);
    renderApp('/', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Сповіщення, непрочитаних: 2' }));
    expect(await screen.findByText('Платіж проведено')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Прочитати всі' }));

    expect(fetchMock).toHaveBeenCalledWith(
      '/notifications/read-all',
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
