import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';

const PROVIDERS = [
  { id: 'prov-power', code: 'city-power', name: 'Міське світло', category: 'ELECTRICITY' },
  { id: 'prov-water', code: 'city-water', name: 'Міська вода', category: 'WATER' },
  { id: 'prov-gas', code: 'gas-network', name: 'Газмережа', category: 'GAS' },
  { id: 'prov-heat', code: 'heat-supply', name: 'Теплопостач', category: 'HEATING' },
  { id: 'prov-net', code: 'fiber-net', name: 'ОптикаНет', category: 'INTERNET' },
  { id: 'prov-mobile', code: 'mobile-one', name: 'Мобільний Один', category: 'MOBILE' },
];

interface SentBatch {
  bills: { providerId: string; accountNumber: string; amount: number }[];
}

/** A fake bank that takes the bills at once and learns the providers' answers by the next question. */
function mockBillsBank({ refused = [], refuseWith }: { refused?: string[]; refuseWith?: Response } = {}) {
  const sent: { body: unknown; key: string | null }[] = [];
  const receipts: string[] = [];
  const amounts = new Map<string, number>();
  const payment = (providerId: string, status: string) => ({
    id: `pay-${providerId}`,
    status,
    currency: 'UAH',
    amount: amounts.get(providerId),
    fee: 1,
    description: null,
  });

  mockFetch(({ url, method, body, headers }) => {
    if (url === '/users/me') return json(TEST_USER);
    if (url === '/bill-payments/providers') return json(PROVIDERS);
    if (url.startsWith('/bill-payments/fee?')) {
      const amount = Number(new URLSearchParams(url.split('?')[1]).get('amount'));
      return json({ currency: 'UAH', amount, fee: 1, total: amount + 1 });
    }
    if (url === '/bill-payments/batch' && method === 'POST') {
      sent.push({ body, key: headers.get('Idempotency-Key') });
      if (refuseWith) return refuseWith;
      const { bills } = body as SentBatch;
      bills.forEach(({ providerId, amount }) => amounts.set(providerId, amount));
      return json(
        bills.map(({ providerId }) => payment(providerId, 'PROCESSING')),
        202,
      );
    }
    if (url.endsWith('/receipt')) {
      receipts.push(url);
      return new Response('%PDF', {
        headers: { 'Content-Disposition': 'attachment; filename="R-2026-00000001.pdf"' },
      });
    }
    const asked = /^\/payments\/pay-(.+)$/.exec(url)?.[1];
    if (asked) return json(payment(asked, refused.includes(asked) ? 'FAILED' : 'COMPLETED'));
    const home = homeAnswer(url);
    return home === undefined ? undefined : json(home);
  });

  return { sent, receipts };
}

async function fillHome() {
  await userEvent.type(await screen.findByLabelText('Місто'), 'Львів');
  await userEvent.type(screen.getByLabelText('Адреса'), 'вул. Зелена, 5');
}

async function type(label: string, text: string) {
  await userEvent.type(screen.getByLabelText(label), text);
}

const pay = () => userEvent.click(screen.getByRole('button', { name: 'Оплатити все разом' }));

describe('PaymentsPage', () => {
  it('pays all six services at once with the payer, the address and the account typed one time', async () => {
    const bank = mockBillsBank();
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    // The name comes from the profile.
    expect(screen.getByLabelText('Прізвище')).toHaveValue('Петренко');
    await type('Особовий рахунок', '4410 012 345');
    for (const label of ['Електроенергія', 'Вода', 'Газ', 'Опалення', 'Інтернет', 'Мобільний']) {
      await type(label, '100');
    }
    await type('Номер телефону', '067 123 45 67');
    expect(await screen.findByText(/^606,00\s₴$/)).toBeInTheDocument();
    await pay();

    expect(await screen.findByText('Усі послуги оплачено')).toBeInTheDocument();
    expect(screen.getByText('Петренко Іван')).toBeInTheDocument();
    expect(screen.getByText('Львів, вул. Зелена, 5')).toBeInTheDocument();
    expect(screen.getAllByText(/оплачено$/, { selector: 'li span' })).toHaveLength(6);
    expect(bank.sent).toHaveLength(1);
    expect(bank.sent[0]?.key).toMatch(/^[0-9a-f-]{36}$/);
    expect(bank.sent[0]?.body).toEqual({
      lastName: 'Петренко',
      firstName: 'Іван',
      city: 'Львів',
      address: 'вул. Зелена, 5',
      fromAccountId: 'acc-uah',
      bills: PROVIDERS.map(({ id }) => ({
        providerId: id,
        accountNumber: id === 'prov-mobile' ? '380671234567' : '4410012345',
        amount: 100,
      })),
    });
  });

  it('pays only the services with a sum and downloads one receipt for them', async () => {
    const bank = mockBillsBank();
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download);
    });
    URL.createObjectURL = vi.fn(() => 'blob:receipt');
    URL.revokeObjectURL = vi.fn();
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await type('Особовий рахунок', '4410012345');
    await type('Вода', '120');
    await type('Газ', '300,50');
    await pay();
    // One button for both bills, not one for each.
    await userEvent.click(await screen.findByRole('button', { name: 'Завантажити квитанцію' }));

    await vi.waitFor(() => expect(downloads).toEqual(['R-2026-00000001.pdf']));
    expect(bank.receipts).toEqual(['/payments/pay-prov-water/receipt']);
    expect((bank.sent[0]?.body as SentBatch).bills).toEqual([
      { providerId: 'prov-water', accountNumber: '4410012345', amount: 120 },
      { providerId: 'prov-gas', accountNumber: '4410012345', amount: 300.5 },
    ]);
    vi.restoreAllMocks();
  });

  it('asks only for the number that is needed: a phone for mobile, an account for the rest', async () => {
    const bank = mockBillsBank();
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await type('Мобільний', '100');
    await pay();

    expect(await screen.findByLabelText('Номер телефону')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Особовий рахунок')).toHaveAttribute('aria-invalid', 'false');

    await type('Номер телефону', '0671234567');
    await pay();

    expect(await screen.findByText('Усі послуги оплачено')).toBeInTheDocument();
    expect(screen.getByText(/\+380 67 123 45 67/)).toBeInTheDocument();
    expect(bank.sent).toHaveLength(1);
  });

  it('says which service was refused and gives the receipt for the paid ones', async () => {
    mockBillsBank({ refused: ['prov-power'] });
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await type('Особовий рахунок', '4410012345');
    await type('Електроенергія', '300');
    await type('Вода', '120');
    await pay();

    expect(await screen.findByText('Частину послуг не оплачено')).toBeInTheDocument();
    expect(screen.getByText(/не оплачено, гроші повернулися/)).toBeInTheDocument();
    // The big amount and the line of the water: the refused 300 is not counted.
    expect(screen.getAllByText(/^120,00\s₴$/)).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Завантажити квитанцію' })).toBeInTheDocument();
  });

  it('shows what the bank says when there is not enough money, and keeps the form', async () => {
    mockBillsBank({ refuseWith: problem(409, 'insufficient-funds', 'Недостатньо коштів на рахунку') });
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await type('Особовий рахунок', '4410012345');
    await type('Вода', '120');
    await pay();

    expect(await screen.findByText('Недостатньо коштів на рахунку')).toBeInTheDocument();
    expect(screen.getByLabelText('Місто')).toHaveValue('Львів');
  });

  it('asks for at least one sum before going to the bank', async () => {
    const bank = mockBillsBank();
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await pay();

    expect(await screen.findByText('Введіть суму хоча б за одну послугу')).toBeInTheDocument();
    expect(bank.sent).toHaveLength(0);
  });
});
