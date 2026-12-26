import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { CREDIT_LINE, homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';
import type { CreditApplication } from '../api/creditApplicationsApi';

const IN_DEBT = {
  ...CREDIT_LINE,
  ownFunds: 0,
  available: 15000,
  debt: 5000,
  statementDebt: 4000,
  leftToRepayInterestFree: 3000,
  minimumPayment: 1200,
  leftForMinimumPayment: 200,
  statementInterestFreeUntil: '2026-11-30',
};

const DECLINED: CreditApplication = {
  id: 'app-1',
  requestedLimit: 50000,
  approvedLimit: null,
  status: 'DECLINED',
  reasons: ['Запит 50000.00 ₴ значно перевищує розрахунковий ліміт'],
  decisionComment: null,
  createdAt: '2026-11-10T10:00:00Z',
  decidedAt: '2026-11-10T10:00:00Z',
};

interface Bank {
  line?: object | null;
  /** What the line becomes once money arrives. */
  lineAfterTopUp?: object;
  statements?: object[];
  applications?: CreditApplication[];
  cards?: object[];
  /** The bank's answer to a new application. */
  decision?: CreditApplication;
}

function mockBank({
  line = null,
  lineAfterTopUp,
  statements = [],
  applications = [],
  cards,
  decision,
}: Bank) {
  let currentLine = line;
  let currentApplications = applications;

  return mockFetch(({ url, method }) => {
    if (url === '/users/me') {
      return json(TEST_USER);
    }
    if (url === '/credit-applications') {
      if (method === 'POST' && decision) {
        currentApplications = [decision, ...currentApplications];
        currentLine = decision.status === 'APPROVED' ? CREDIT_LINE : currentLine;
        return json(decision, 201);
      }
      return json(currentApplications);
    }
    if (url === '/credit-line') {
      return currentLine ? json(currentLine) : problem(404, 'credit-line-not-found', 'Немає');
    }
    if (url === '/credit-line/statements') {
      return json(statements);
    }
    if (url === '/cards' && cards) {
      return json(cards);
    }
    if (url === '/payments/top-up') {
      currentLine = lineAfterTopUp ?? currentLine;
      return json({ id: 'p1', amount: 3000, currency: 'UAH' }, 201);
    }
    const answer = homeAnswer(url);
    return answer === undefined ? undefined : json(answer);
  });
}

describe('CreditLinePage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-17T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('says what is owed for last month, by when, and what is being spent now', async () => {
    mockBank({ line: IN_DEBT });
    renderApp('/credit-line', { loggedIn: true });

    const grace = (await screen.findByRole('heading', { name: 'Пільговий період' })).closest('section');
    const [statement, current] = within(grace as HTMLElement).getAllByRole('listitem');

    expect(statement).toHaveTextContent(/Борг за жовтень.*Залишилося днів: 13.*3\s000,00\s₴/);
    expect(statement).toHaveTextContent(/до 30\sлистопада.*Щонайменше 200,00\s₴/);
    expect(current).toHaveTextContent(/Витрати за листопад.*2\s000,00\s₴.*до 31\sгрудня/);
    expect(screen.getByRole('img', { name: 'Використано 25% ліміту' })).toBeInTheDocument();
  });

  it('repays the interest-free sum with one press', async () => {
    const fetchMock = mockBank({ line: IN_DEBT });
    renderApp('/credit-line', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: /Щоб без відсотків/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Поповнити' }));

    expect(await screen.findByText(/Зараховано 3\s000,00\s₴/)).toBeInTheDocument();
    const sent = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(String(sent?.[1]?.body))).toMatchObject({ accountId: 'acc-uah', amount: 3000 });
    expect(fetchMock.mock.calls.filter(([url]) => url === '/credit-line')).toHaveLength(2);
  });

  it('keeps the confirmation on the screen when the whole debt is repaid', async () => {
    mockBank({ line: IN_DEBT, lineAfterTopUp: { ...CREDIT_LINE, ownFunds: 0 } });
    renderApp('/credit-line', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: /Увесь борг/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Поповнити' }));

    expect(await screen.findByText('Боргу за жовтень немає.')).toBeInTheDocument();
    expect(await screen.findByText(/^Зараховано/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Увесь борг/ })).not.toBeInTheDocument();
  });

  it('does not offer to repay when nothing is owed', async () => {
    mockBank({ line: CREDIT_LINE });
    renderApp('/credit-line', { loggedIn: true });

    expect(await screen.findByText('Боргу за жовтень немає.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Погасити борг' })).not.toBeInTheDocument();
    expect(await screen.findByText(/Перша виписка з’явиться/)).toBeInTheDocument();
  });

  it('shows what an overdue month cost', async () => {
    const statement = {
      period: '2026-09',
      closingDebt: 8000,
      minimumPayment: 400,
      dueDate: '2026-10-31',
      status: 'OVERDUE',
      repaid: 0,
      interest: 200,
      lateFee: 100,
    };
    mockBank({ line: IN_DEBT, statements: [statement] });
    renderApp('/credit-line', { loggedIn: true });

    const row = (await screen.findByText('Вересень 2026')).closest('li');
    expect(row).toHaveTextContent(/нараховано 300,00\s₴/);
    expect(row).toHaveTextContent('Прострочено');
  });

  it('opens the line at once when the bank approves', async () => {
    mockBank({
      decision: { ...DECLINED, id: 'app-2', status: 'APPROVED', requestedLimit: 5000, approvedLimit: 5000 },
    });
    renderApp('/credit-line', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: /^5\s000$/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Подати заявку' }));

    expect(await screen.findByText(/Ліміт 5\s000,00\s₴ відкрито/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Доступно для оплат' })).toBeInTheDocument();
  });

  it('explains a refusal and lets the client apply again', async () => {
    mockBank({ applications: [DECLINED] });
    renderApp('/credit-line', { loggedIn: true });

    expect(await screen.findByText('Відмовлено')).toBeInTheDocument();
    expect(screen.getByText(/значно перевищує/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Подати заявку' })).toBeInTheDocument();
  });

  it('has no form while an employee is deciding', async () => {
    mockBank({ applications: [{ ...DECLINED, status: 'MANUAL_REVIEW', decidedAt: null }] });
    renderApp('/credit-line', { loggedIn: true });

    expect(await screen.findByText('На розгляді')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Подати заявку' })).not.toBeInTheDocument();
  });

  it('checks the limit before asking the bank', async () => {
    const fetchMock = mockBank({});
    renderApp('/credit-line', { loggedIn: true });

    await userEvent.type(await screen.findByLabelText('Бажаний ліміт'), '499');
    await userEvent.click(screen.getByRole('button', { name: 'Подати заявку' }));

    expect(await screen.findByText(/^Від 500 до 100\s000$/)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  it('sends a client without a universal card to the cards', async () => {
    mockBank({ cards: [] });
    renderApp('/credit-line', { loggedIn: true });

    expect(await screen.findByRole('link', { name: 'Випустити картку' })).toHaveAttribute('href', '/cards');
    expect(screen.queryByRole('button', { name: 'Подати заявку' })).not.toBeInTheDocument();
  });
});
