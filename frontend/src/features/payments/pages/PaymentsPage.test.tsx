import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';

const PROVIDERS = [
  { id: 'prov-power', code: 'city-power', name: 'Міське світло', category: 'ELECTRICITY' },
  { id: 'prov-mobile', code: 'mobile-one', name: 'Мобільний Один', category: 'MOBILE' },
];

/** A fake bank that takes a bill at once and learns the provider's answer by the next question. */
function mockBillsBank({
  result = 'COMPLETED',
  refuseWith,
}: { result?: string; refuseWith?: Response } = {}) {
  const sent: { body: unknown; key: string | null }[] = [];
  const payment = { id: 'pay-1', currency: 'UAH', amount: 300, fee: 1.5, description: null };

  mockFetch(({ url, method, body, headers }) => {
    if (url === '/users/me') return json(TEST_USER);
    if (url === '/bill-payments/providers') return json(PROVIDERS);
    if (url.startsWith('/bill-payments/fee?')) {
      return json({ currency: 'UAH', amount: 300, fee: 1.5, total: 301.5 });
    }
    if (url === '/bill-payments' && method === 'POST') {
      sent.push({ body, key: headers.get('Idempotency-Key') });
      return refuseWith ?? json({ ...payment, status: 'PROCESSING' }, 202);
    }
    if (url === '/payments/pay-1') return json({ ...payment, status: result });
    if (url === '/payments/pay-1/receipt') {
      return new Response('%PDF', {
        headers: { 'Content-Disposition': 'attachment; filename="R-2026-00000001.pdf"' },
      });
    }
    const home = homeAnswer(url);
    return home === undefined ? undefined : json(home);
  });

  return { sent };
}

async function fillBill(label: string, accountNumber: string) {
  await userEvent.type(await screen.findByLabelText(label), accountNumber);
  await userEvent.type(screen.getByLabelText('Сума'), '300');
}

describe('PaymentsPage', () => {
  it('shows the fee, pays once and waits for the provider’s answer', async () => {
    const bank = mockBillsBank();
    renderApp('/payments', { loggedIn: true });

    await fillBill('Особовий рахунок', '4410 012 345');
    expect(await screen.findByText(/^301,50\s₴$/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Оплатити' }));

    expect(await screen.findByText('Платіж виконано')).toBeInTheDocument();
    expect(bank.sent).toHaveLength(1);
    expect(bank.sent[0]?.body).toEqual({
      providerId: 'prov-power',
      accountNumber: '4410012345',
      fromAccountId: 'acc-uah',
      amount: 300,
    });
    expect(bank.sent[0]?.key).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('pays a mobile operator by a phone number typed the usual way', async () => {
    const bank = mockBillsBank();
    renderApp('/payments', { loggedIn: true });

    await userEvent.click(await screen.findByRole('radio', { name: /Мобільний Один/ }));
    await fillBill('Номер телефону', '067 123 45 67');
    await userEvent.click(screen.getByRole('button', { name: 'Оплатити' }));

    expect(await screen.findByText('+380 67 123 45 67')).toBeInTheDocument();
    expect(bank.sent[0]?.body).toMatchObject({ providerId: 'prov-mobile', accountNumber: '380671234567' });
  });

  it('says that the money came back when the provider refuses', async () => {
    mockBillsBank({ result: 'FAILED' });
    renderApp('/payments', { loggedIn: true });

    await fillBill('Особовий рахунок', '4410012000');
    await userEvent.click(screen.getByRole('button', { name: 'Оплатити' }));

    expect(await screen.findByText('Платіж не пройшов')).toBeInTheDocument();
    expect(screen.getByText(/повернулися на рахунок/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Завантажити квитанцію' })).not.toBeInTheDocument();
  });

  it('shows "not enough money" under the amount', async () => {
    mockBillsBank({ refuseWith: problem(409, 'insufficient-funds', 'Недостатньо коштів на рахунку') });
    renderApp('/payments', { loggedIn: true });

    await fillBill('Особовий рахунок', '4410012345');
    await userEvent.click(screen.getByRole('button', { name: 'Оплатити' }));

    expect(await screen.findByText('Недостатньо коштів на рахунку')).toBeInTheDocument();
    expect(screen.getByLabelText('Сума')).toHaveAttribute('aria-invalid', 'true');
  });

  it('downloads the receipt under the bank’s own file name', async () => {
    mockBillsBank();
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download);
    });
    URL.createObjectURL = vi.fn(() => 'blob:receipt');
    URL.revokeObjectURL = vi.fn();
    renderApp('/payments', { loggedIn: true });

    await fillBill('Особовий рахунок', '4410012345');
    await userEvent.click(screen.getByRole('button', { name: 'Оплатити' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Завантажити квитанцію' }));

    await vi.waitFor(() => expect(downloads).toEqual(['R-2026-00000001.pdf']));
    vi.restoreAllMocks();
  });
});
