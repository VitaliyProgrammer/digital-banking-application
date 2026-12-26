import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { ACCOUNTS, homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';
import type { TicketDetails } from '../api/supportApi';

const EMPLOYEE = { ...TEST_USER, id: 'staff1', firstName: 'Ольга', role: 'SUPPORT' };

const TICKET: TicketDetails = {
  ticket: {
    id: 't1',
    subject: 'Не працює картка',
    status: 'OPEN',
    assigneeId: null,
    closesAt: null,
    createdAt: '2026-11-17T10:00:00Z',
    updatedAt: '2026-11-17T10:00:00Z',
  },
  messages: [
    {
      id: 'm1',
      fromStaff: false,
      replyToId: null,
      read: false,
      body: 'Термінал не приймає',
      createdAt: '2026-11-17T10:00:00Z',
    },
  ],
};

const takenBy = (assigneeId: string): TicketDetails => ({
  ...TICKET,
  ticket: { ...TICKET.ticket, status: 'IN_PROGRESS', assigneeId },
});

/** A fake support desk with one ticket. */
function mockDesk(start: TicketDetails, { tooLate = false } = {}) {
  let details = start;
  const calls: string[] = [];
  const reads: string[] = [];

  mockFetch(({ url, method, body }) => {
    if (url === '/users/me') return json(EMPLOYEE);
    if (url.startsWith('/notifications')) {
      return json({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, count: 0 });
    }
    if (url.startsWith('/admin/support/tickets?')) {
      const content = url.includes(`status=${details.ticket.status}&`) ? [details.ticket] : [];
      return json({ content, page: 0, size: 100, totalElements: content.length, totalPages: 1 });
    }
    if (!url.startsWith('/admin/support/tickets/t1')) return undefined;

    if (url.endsWith('/read')) {
      reads.push((body as { messageId: string }).messageId);
      details = { ...details, messages: details.messages.map((item) => ({ ...item, read: true })) };
      return json(details);
    }
    if (url !== '/admin/support/tickets/t1')
      calls.push(`${method} ${url.replace('/admin/support/tickets', '')}`);
    if (url.endsWith('/take')) {
      if (tooLate) {
        details = takenBy('staff2');
        return problem(409, 'ticket-already-taken', 'Звернення вже взяв інший працівник');
      }
      details = takenBy(EMPLOYEE.id);
    }
    if (url.endsWith('/messages') || url.endsWith('/ask-resolved')) {
      const text = (body as { message: string }).message;
      details = {
        ...details,
        messages: [
          ...details.messages,
          {
            id: 'm2',
            fromStaff: true,
            replyToId: null,
            read: false,
            body: text,
            createdAt: '2026-11-17T10:05:00Z',
          },
        ],
      };
    }
    if (url.endsWith('/ask-resolved')) {
      details = { ...details, ticket: { ...details.ticket, closesAt: '2026-11-20T10:00:00Z' } };
    }
    if (url.endsWith('/resolve')) {
      details = { ...details, ticket: { ...details.ticket, status: 'RESOLVED' } };
    }
    if (url.endsWith('/client')) return json({ client: TEST_USER, accounts: ACCOUNTS.slice(0, 1) });
    return json(details, method === 'POST' ? 201 : 200);
  });

  return { calls, reads };
}

describe('StaffSupportPage', () => {
  it('meets an employee at the login instead of the client screens', async () => {
    mockDesk(TICKET);
    renderApp('/cards', { loggedIn: true });

    expect(await screen.findByRole('heading', { level: 1, name: 'Звернення клієнтів' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Картки' })).not.toBeInTheDocument();
  });

  it('takes a ticket, answers it and resolves it', async () => {
    const desk = mockDesk(TICKET);
    renderApp('/staff/support', { loggedIn: true });

    const take = await screen.findByRole('button', { name: 'Взяти в роботу' });
    expect(desk.reads).toEqual([]);
    await userEvent.click(take);
    await userEvent.type(await screen.findByLabelText('Ваше повідомлення'), 'Перевіряємо{Enter}');
    expect(await within(screen.getByRole('log')).findByText('Перевіряємо')).toBeInTheDocument();

    expect(screen.getByRole('radio', { name: 'В роботі' })).toBeChecked();
    expect(desk.reads).toEqual(['m1']);
    await userEvent.click(screen.getByRole('button', { name: 'Позначити вирішеним' }));
    expect(await screen.findByText('Зараз ніхто не веде звернень.')).toBeInTheDocument();
    expect(desk.calls).toEqual(['POST /t1/take', 'POST /t1/messages', 'POST /t1/resolve']);
  });

  it('asks the client whether it is resolved', async () => {
    const desk = mockDesk(takenBy(EMPLOYEE.id));
    renderApp('/staff/support?list=IN_PROGRESS', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Запитати, чи вирішено' }));

    expect(await screen.findByText('Чи вирішено ваше питання?')).toBeInTheDocument();
    expect(screen.getByText(/^Чекаємо на відповідь клієнта/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Запитати, чи вирішено' })).not.toBeInTheDocument();
    expect(desk.calls).toEqual(['POST /t1/ask-resolved']);
  });

  it('says so when another employee was faster', async () => {
    mockDesk(TICKET, { tooLate: true });
    renderApp('/staff/support?ticket=t1', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Взяти в роботу' }));

    expect(await screen.findByText('Звернення вже взяв інший працівник')).toBeInTheDocument();
    expect(await screen.findByText('Це звернення веде інший працівник.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Ваше повідомлення')).not.toBeInTheDocument();
  });

  it('asks for the accounts of the client only when the employee opens them', async () => {
    const desk = mockDesk(takenBy(EMPLOYEE.id));
    renderApp('/staff/support?list=IN_PROGRESS', { loggedIn: true });

    const show = await screen.findByRole('button', { name: 'Показати рахунки' });
    expect(desk.calls).toEqual([]);
    await userEvent.click(show);

    expect(await screen.findByText('ivan@example.com')).toBeInTheDocument();
    expect(desk.calls).toEqual(['GET /t1/client']);
  });
});

describe('a client', () => {
  it('cannot open the support desk', async () => {
    mockFetch(({ url }) => {
      if (url === '/users/me') return json(TEST_USER);
      const answer = homeAnswer(url);
      return answer === undefined ? undefined : json(answer);
    });
    const router = renderApp('/staff/support', { loggedIn: true });

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByRole('link', { name: 'Картки' })).toBeInTheDocument();
  });
});
