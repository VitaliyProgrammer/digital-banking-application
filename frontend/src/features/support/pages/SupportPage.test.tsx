import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';
import type { Reply, Ticket, TicketDetails, TicketMessage, TicketStatus } from '../api/supportApi';

const message = (id: string, body: string, fromStaff = false): TicketMessage => ({
  id,
  body,
  fromStaff,
  replyToId: null,
  createdAt: '2026-11-17T10:00:00Z',
});

const details = (id: string, subject: string, status: TicketStatus, messages: TicketMessage[]) => ({
  ticket: {
    id,
    subject,
    status,
    assigneeId: null,
    createdAt: '2026-11-17T10:00:00Z',
    updatedAt: '2026-11-17T10:00:00Z',
  },
  messages,
});

const CARD = details('t1', 'Не працює картка', 'IN_PROGRESS', [
  message('m1', 'Картку не приймає термінал'),
  message('m2', 'Перевіряємо, зачекайте', true),
]);
const RATE = details('t2', 'Курс долара', 'RESOLVED', [message('m3', 'Який курс?')]);

/** A fake support desk. */
function mockSupport(start: TicketDetails[], { refuseReplies = false } = {}) {
  let tickets = start;
  const sent: { url: string; body: unknown }[] = [];

  mockFetch(({ url, method, body }) => {
    if (url === '/users/me') return json(TEST_USER);
    if (url === '/support/tickets' && method === 'POST') {
      sent.push({ url, body });
      const { subject, message: text } = body as { subject: string; message: string };
      const opened = details('t9', subject, 'OPEN', [message('m9', text)]);
      tickets = [opened, ...tickets];
      return json(opened, 201);
    }
    if (url === '/support/tickets') return json(tickets.map(({ ticket }): Ticket => ticket));

    const found = tickets.find(({ ticket }) => url.startsWith(`/support/tickets/${ticket.id}`));
    if (found && method === 'POST') {
      sent.push({ url, body });
      if (refuseReplies) return problem(409, 'ticket-resolved', 'Звернення вже закрито');
      const answered = {
        ...found,
        messages: [
          ...found.messages,
          { ...message('m8', (body as Reply).message), replyToId: (body as Reply).replyToId },
        ],
      };
      tickets = tickets.map((item) => (item === found ? answered : item));
      return json(answered, 201);
    }
    if (found) return json(found);

    const answer = homeAnswer(url);
    return answer === undefined ? undefined : json(answer);
  });

  return { sent };
}

describe('SupportPage', () => {
  it('opens the first ticket and shows it as a conversation', async () => {
    const support = mockSupport([]);
    renderApp('/support', { loggedIn: true });

    await userEvent.type(await screen.findByLabelText('Тема'), 'Переказ не дійшов');
    await userEvent.type(screen.getByLabelText('Повідомлення'), 'Відправлено вчора');
    await userEvent.click(screen.getByRole('button', { name: 'Надіслати звернення' }));

    expect(await screen.findByRole('heading', { name: 'Переказ не дійшов' })).toBeInTheDocument();
    expect(within(screen.getByRole('log')).getByText('Відправлено вчора')).toBeInTheDocument();
    expect(support.sent[0]?.body).toEqual({ subject: 'Переказ не дійшов', message: 'Відправлено вчора' });
  });

  it('does not send an empty ticket', async () => {
    const support = mockSupport([]);
    renderApp('/support', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Надіслати звернення' }));

    expect(await screen.findAllByText('Заповніть це поле')).toHaveLength(2);
    expect(support.sent).toHaveLength(0);
  });

  it('sends a reply with Enter and keeps a new line for Shift + Enter', async () => {
    const support = mockSupport([CARD]);
    renderApp('/support', { loggedIn: true });

    const field = await screen.findByLabelText('Ваше повідомлення');
    await userEvent.type(field, 'Дякую{Shift>}{Enter}{/Shift}Чекаю{Enter}');

    expect(await within(screen.getByRole('log')).findByText(/Дякую\s+Чекаю/)).toBeInTheDocument();
    expect(support.sent).toEqual([
      { url: '/support/tickets/t1/messages', body: { message: 'Дякую\nЧекаю', replyToId: null } },
    ]);
    expect(field).toHaveValue('');
  });

  it('answers a certain message and finds it again from the quote', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const support = mockSupport([CARD]);
    renderApp('/support', { loggedIn: true });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Відповісти на «Перевіряємо, зачекайте»' }),
    );
    expect(screen.getByLabelText('Ваше повідомлення')).toHaveFocus();
    await userEvent.keyboard('Добре{Enter}');

    const quote = await screen.findByRole('button', { name: /^Підтримка\s*Перевіряємо, зачекайте$/ });
    expect(support.sent[0]?.body).toEqual({ message: 'Добре', replyToId: 'm2' });
    expect(
      screen.queryByRole('button', { name: 'Не відповідати на це повідомлення' }),
    ).not.toBeInTheDocument();

    await userEvent.click(quote);
    expect(scrollIntoView).toHaveBeenCalled();
  });

  it('keeps the text when the bank did not take it', async () => {
    mockSupport([CARD], { refuseReplies: true });
    renderApp('/support', { loggedIn: true });

    await userEvent.type(await screen.findByLabelText('Ваше повідомлення'), 'Ще питання{Enter}');

    expect(await screen.findByText('Звернення вже закрито')).toBeInTheDocument();
    expect(screen.getByLabelText('Ваше повідомлення')).toHaveValue('Ще питання');
  });

  it('offers a new ticket instead of a reply to a resolved one', async () => {
    mockSupport([CARD, RATE]);
    renderApp('/support', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: /Курс долара/ }));

    expect(await screen.findByText('Який курс?')).toBeInTheDocument();
    expect(screen.queryByLabelText('Ваше повідомлення')).not.toBeInTheDocument();
  });
});
