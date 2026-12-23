import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';

const REMINDER = 'Підтвердіть пошту';

/** A bank where the client's email waits for the confirmation. */
function mockUnconfirmedClient() {
  const bank = { confirmed: false, resent: 0, tokens: [] as unknown[] };

  mockFetch(({ url, body }) => {
    if (url === '/users/me') return json({ ...TEST_USER, emailConfirmed: bank.confirmed });
    if (url === '/users/me/email-confirmation') {
      bank.resent += 1;
      return new Response(null, { status: 202 });
    }
    if (url === '/authentication/email-confirmation/confirm') {
      bank.tokens.push(body);
      bank.confirmed = true;
      return new Response(null, { status: 204 });
    }
    const home = homeAnswer(url);
    return home === undefined ? undefined : json(home);
  });

  return bank;
}

describe('email confirmation', () => {
  it('confirms the email by the link, without logging in', async () => {
    const bank = mockUnconfirmedClient();
    renderApp('/confirm-email?token=from-email');

    expect(await screen.findByText(/^Пошту підтверджено/)).toBeInTheDocument();
    expect(bank.tokens).toEqual([{ token: 'from-email' }]);
    expect(screen.getByRole('link', { name: 'Увійти' })).toBeInTheDocument();
  });

  it('explains an expired link', async () => {
    mockFetch(() => problem(400, 'invalid-email-confirmation-token', 'Посилання недійсне'));
    renderApp('/confirm-email?token=old');

    expect(await screen.findByRole('alert')).toHaveTextContent('Посилання недійсне');
  });

  it('reminds the client, sends the email again and disappears once the email is confirmed', async () => {
    const bank = mockUnconfirmedClient();
    renderApp('/', { loggedIn: true });

    expect(await screen.findByRole('region', { name: REMINDER })).toHaveTextContent('ivan@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Надіслати ще раз' }));
    expect(await screen.findByText(/^Новий лист уже в дорозі/)).toBeInTheDocument();
    expect(bank.resent).toBe(1);

    // The link was opened in another tab; the client comes back to this one.
    bank.confirmed = true;
    window.dispatchEvent(new Event('focus'));
    await waitFor(() => expect(screen.queryByRole('region', { name: REMINDER })).not.toBeInTheDocument());
  });

  it('does not bother a client whose email is confirmed', async () => {
    const bank = mockUnconfirmedClient();
    bank.confirmed = true;
    renderApp('/', { loggedIn: true });

    expect(await screen.findByRole('navigation', { name: 'Головне меню' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: REMINDER })).not.toBeInTheDocument();
  });
});
