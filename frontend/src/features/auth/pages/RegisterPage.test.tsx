import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';

/** The part of Chrome's password manager the page talks to. */
function mockPasswordManager() {
  const store = vi.fn<(credential: unknown) => Promise<void>>(() => Promise.resolve());
  vi.stubGlobal('PasswordCredential', function PasswordCredential(data: object) {
    return data;
  });
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator) as object, { credentials: { store } }));
  return store;
}

async function registerWithGeneratedPassword(): Promise<string> {
  await userEvent.type(screen.getByLabelText("Ім'я"), 'Іван');
  await userEvent.type(screen.getByLabelText('Прізвище'), 'Петренко');
  await userEvent.type(screen.getByLabelText('Email'), 'ivan@example.com');
  await userEvent.click(screen.getByRole('button', { name: 'Згенерувати надійний пароль' }));
  const password = screen.getByLabelText<HTMLInputElement>('Пароль').value;
  await userEvent.click(screen.getByRole('button', { name: 'Відкрити рахунок' }));
  return password;
}

describe('RegisterPage', () => {
  it('asks the browser to save the generated password once the account is open', async () => {
    const store = mockPasswordManager();
    mockFetch(({ url }) => {
      if (url === '/authentication/register') return json(TEST_USER, 201);
      if (url === '/authentication/login') return json({ accessToken: 'access', refreshToken: 'refresh' });
      if (url === '/users/me') return json(TEST_USER);
      const home = homeAnswer(url);
      return home === undefined ? undefined : json(home);
    });
    renderApp('/register');

    const password = await registerWithGeneratedPassword();

    expect(password).toHaveLength(16);
    await waitFor(() => expect(store).toHaveBeenCalledTimes(1));
    expect(store.mock.calls[0]?.[0]).toMatchObject({ id: 'ivan@example.com', password });
  });

  it('does not save a password the bank has refused', async () => {
    const store = mockPasswordManager();
    mockFetch(({ url }) =>
      url === '/authentication/register' ? problem(409, 'email-taken', 'Такий email уже є') : undefined,
    );
    renderApp('/register');

    await registerWithGeneratedPassword();

    expect(await screen.findByRole('alert')).toHaveTextContent('Такий email уже є');
    expect(store).not.toHaveBeenCalled();
  });
});
