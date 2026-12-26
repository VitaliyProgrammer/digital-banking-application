import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { ACCOUNTS, CARDS, homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';
import type { Business, TaxPeriod } from '../api/businessApi';

const BUSINESS: Business = {
  id: 'b1',
  name: 'ФОП Петренко Іван',
  taxId: '1234567890',
  kvedCodes: ['62.01', '62.02'],
  taxGroup: 'GROUP_3',
  vatPayer: false,
  registeredOn: '2024-03-15',
  businessAccountId: 'acc-fop',
  businessAccountNumber: 'UA213223130000026007233566009',
  businessBalance: 9500,
  autoPayTax: false,
  taxReserve: 500,
  taxRatePercent: 5,
  monthlyTax: 0,
  quarter: '2026-Q4',
  quarterIncome: 10000,
  quarterTax: 500,
};

const Q4: TaxPeriod = {
  period: '2026-Q4',
  dueDate: '2027-02-19',
  amount: 500,
  paid: 0,
  left: 500,
  status: 'ACCRUING',
};

const ACCOUNT = { ...ACCOUNTS[0], id: 'acc-fop', type: 'BUSINESS', balance: 9500, creditLimit: null };
const CARD = { ...CARDS[0], id: 'card-fop', accountId: 'acc-fop', type: 'BUSINESS' };

/** A fake bank: the business may appear, the tax may be paid, the auto-pay may be switched. */
function mockBank({ business, periods = [Q4] }: { business: Business | null; periods?: TaxPeriod[] }) {
  const sent: { method: string; url: string; body: unknown }[] = [];
  let current = business;
  let taxPeriods = periods;

  mockFetch(({ url, method, body }) => {
    if (method !== 'GET') sent.push({ method, url, body });
    if (url === '/users/me') return json(TEST_USER);
    if (url === '/accounts') return json([...ACCOUNTS, ACCOUNT]);
    if (url === '/cards') return json([...CARDS, CARD]);
    if (url.startsWith('/accounts/acc-fop/transactions')) {
      return json({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
    }
    if (url === '/business' && method === 'POST') {
      current = BUSINESS;
      return json(BUSINESS, 201);
    }
    if (url === '/business') return current ? json(current) : problem(404, 'business-not-found', 'Немає');
    if (url === '/business/tax-auto-pay' && current) {
      current = { ...current, ...{ autoPayTax: (body as { enabled: boolean }).enabled } };
      return json(current);
    }
    if (url === '/business/incomes') {
      return json([{ paymentId: 'p1', amount: 10000, tax: 500, createdAt: '2026-11-17T10:00:00Z' }]);
    }
    if (url === '/tax/periods') return json(taxPeriods);
    if (url === '/tax/periods/2026-Q4/payments') {
      taxPeriods = [{ ...Q4, paid: 500, left: 0 }];
      return json({ id: 'pay-tax', status: 'COMPLETED', currency: 'UAH', amount: 500, fee: 0 }, 201);
    }
    const answer = homeAnswer(url);
    return answer === undefined ? undefined : json(answer);
  });

  return { sent };
}

describe('BusinessPage', () => {
  it('opens a business account with what the client registered with', async () => {
    const bank = mockBank({ business: null });
    renderApp('/business', { loggedIn: true });

    expect(await screen.findByLabelText('Назва')).toHaveValue('ФОП Петренко Іван');
    await userEvent.type(screen.getByLabelText('РНОКПП'), '1234567890');
    await userEvent.type(screen.getByLabelText('Дата реєстрації'), '2024-03-15');
    await userEvent.type(screen.getByLabelText('КВЕД'), '62.01, 62.02');
    await userEvent.click(screen.getByRole('button', { name: 'Відкрити рахунок ФОП' }));

    expect(await screen.findByRole('heading', { name: 'ФОП Петренко Іван' })).toBeInTheDocument();
    expect(bank.sent[0]?.body).toEqual({
      name: 'ФОП Петренко Іван',
      taxId: '1234567890',
      kvedCodes: ['62.01', '62.02'],
      taxGroup: 'GROUP_3',
      vatPayer: false,
      registeredOn: '2024-03-15',
    });
  });

  it('does not leave the VAT box ticked for a group that cannot pay it', async () => {
    const bank = mockBank({ business: null });
    renderApp('/business', { loggedIn: true });

    await userEvent.click(await screen.findByLabelText('Платник ПДВ'));
    await userEvent.click(screen.getByRole('radio', { name: /^2\sгрупа$/ }));
    expect(screen.queryByLabelText('Платник ПДВ')).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('РНОКПП'), '123');
    await userEvent.type(screen.getByLabelText('КВЕД'), '6201');
    await userEvent.click(screen.getByRole('button', { name: 'Відкрити рахунок ФОП' }));

    expect(await screen.findByText('РНОКПП — це 10 цифр')).toBeInTheDocument();
    expect(screen.getByText('Код КВЕД має вигляд 62.01')).toBeInTheDocument();
    expect(bank.sent).toHaveLength(0);

    await userEvent.click(screen.getByRole('radio', { name: /^3\sгрупа$/ }));
    expect(screen.getByLabelText('Платник ПДВ')).not.toBeChecked();
  });

  it('shows the income with its tax and pays the tax with a receipt', async () => {
    const bank = mockBank({ business: BUSINESS });
    renderApp('/business', { loggedIn: true });

    expect(await screen.findByText(/^на податок 500,00\s₴$/)).toBeInTheDocument();
    const row = (await screen.findByText('IV квартал 2026')).closest('li') as HTMLElement;
    expect(row).toHaveTextContent(/податок 500,00\s₴ · до 19\sлютого 2027/);

    await userEvent.click(within(row).getByRole('button', { name: /^Сплатити 500,00\s₴$/ }));

    expect(await screen.findByText(/^Податок 500,00\s₴ сплачено$/)).toBeInTheDocument();
    expect(bank.sent).toEqual([{ method: 'POST', url: '/tax/periods/2026-Q4/payments', body: undefined }]);
    expect(screen.queryByRole('button', { name: /^Сплатити/ })).not.toBeInTheDocument();
  });

  it('does not offer to pay when neither place has the whole sum', async () => {
    mockBank({ business: { ...BUSINESS, businessBalance: 300, taxReserve: 400 } });
    renderApp('/business', { loggedIn: true });

    expect(await screen.findByText(/^Недостатньо коштів/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Сплатити/ })).not.toBeInTheDocument();
  });

  it('switches the auto-pay on', async () => {
    const bank = mockBank({ business: BUSINESS });
    renderApp('/business', { loggedIn: true });

    await userEvent.click(await screen.findByLabelText('Сплачувати автоматично'));

    expect(await screen.findByLabelText('Сплачувати автоматично')).toBeChecked();
    expect(bank.sent).toEqual([{ method: 'PUT', url: '/business/tax-auto-pay', body: { enabled: true } }]);
  });
});
