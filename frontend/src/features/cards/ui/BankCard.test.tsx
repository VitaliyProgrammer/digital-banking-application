import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { CARDS } from '@/test/homeFixtures';
import type { Card } from '../api/cardsApi';
import { BankCard } from './BankCard';

const CARD = CARDS[0] as Card;
const DETAILS = { number: '4999 9931 7745 2048', expiry: '11/29', cvv: '123' };

function renderCard(card: Card = CARD) {
  const user = userEvent.setup();
  const writeText = vi.spyOn(navigator.clipboard, 'writeText');
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <BankCard card={card} currency="UAH" holderName="IVAN PETRENKO" />
    </QueryClientProvider>,
  );
  return { user, writeText };
}

const copyButton = () => screen.getByRole('button', { name: 'Скопіювати номер' });

describe('BankCard', () => {
  it('copies the full number from the front without turning the card over', async () => {
    const bank = mockFetch(({ url }) => (url === '/cards/card-1/details' ? json(DETAILS) : undefined));
    const { user, writeText } = renderCard();
    expect(bank).not.toHaveBeenCalled();

    await user.click(copyButton());

    expect(await screen.findAllByText('Номер скопійовано')).not.toHaveLength(0);
    expect(writeText).toHaveBeenCalledExactlyOnceWith('4999993177452048');
    expect(screen.getByRole('button', { name: 'Показати реквізити картки' })).toBeInTheDocument();
    expect(screen.queryByText('4999 9931 7745 2048')).not.toBeInTheDocument();
  });

  it('copies the number from the back without asking the bank again', async () => {
    const bank = mockFetch(({ url }) => (url === '/cards/card-1/details' ? json(DETAILS) : undefined));
    const { user, writeText } = renderCard();

    await user.click(screen.getByRole('button', { name: 'Показати реквізити картки' }));
    await screen.findByText('4999 9931 7745 2048');
    await user.click(copyButton());

    expect(writeText).toHaveBeenCalledExactlyOnceWith('4999993177452048');
    expect(bank).toHaveBeenCalledTimes(1);
  });

  it('says so when the number could not be copied', async () => {
    mockFetch(() => problem(500, 'internal-error', 'x'));
    const { user, writeText } = renderCard();

    await user.click(copyButton());

    expect(await screen.findAllByText('Не вдалося скопіювати')).not.toHaveLength(0);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('has nothing to copy on a closed card', () => {
    renderCard({ ...CARD, status: 'CLOSED' });

    expect(screen.queryByRole('button', { name: 'Скопіювати номер' })).not.toBeInTheDocument();
  });
});
