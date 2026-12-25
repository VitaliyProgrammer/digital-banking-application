import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { json, mockFetch } from '@/test/fetchMock';
import { CARDS, homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';
import { drawPdf } from '../lib/drawPdf';

// jsdom has no canvas to draw on.
vi.mock('../lib/drawPdf', () => ({ drawPdf: vi.fn() }));

const BILLS = {
  paymentId: 'pay-1',
  type: 'BILL_PAYMENT',
  currency: 'UAH',
  amount: 1576.34,
  description: 'Міське світло, 4410012345',
  services: ['ELECTRICITY', 'WATER'],
  completedAt: '2026-11-17T10:00:00Z',
};
const GAS = { ...BILLS, paymentId: 'pay-2', amount: 300, services: ['GAS'], description: 'Газмережа, 441' };
const TRANSFER = {
  ...BILLS,
  paymentId: 'pay-3',
  type: 'TRANSFER',
  services: [],
  description: 'За каву',
  completedAt: '2026-11-16T10:00:00Z',
};

const CLOSED_CARD = {
  ...CARDS[0],
  id: 'card-old',
  type: 'VIRTUAL',
  status: 'CLOSED',
  maskedNumber: '**** **** **** 7310',
};

function mockReceiptsBank() {
  const asked: string[] = [];
  mockFetch(({ url }) => {
    asked.push(url);
    if (url === '/users/me') return json(TEST_USER);
    if (url === '/cards') return json([...CARDS, CLOSED_CARD]);
    if (url.startsWith('/receipts?')) {
      const params = new URLSearchParams(url.split('?')[1]);
      const page = Number(params.get('page'));
      const kind = params.get('kind');
      if (params.get('cardId') === 'card-old') {
        return json({ content: kind ? [] : [GAS], page, size: 20, totalElements: 1, totalPages: 1 });
      }
      if (kind === 'TAXES') return json({ content: [], page, size: 20, totalElements: 0, totalPages: 0 });
      const content = kind === 'TRANSFERS' ? [TRANSFER] : [[BILLS, GAS], [TRANSFER]][page];
      return json({ content, page, size: 20, totalElements: 3, totalPages: kind ? 1 : 2 });
    }
    if (url.endsWith('/receipt')) {
      return new Response('%PDF', {
        headers: { 'Content-Disposition': 'attachment; filename="R-2026-00000007.pdf"' },
      });
    }
    const home = homeAnswer(url);
    return home === undefined ? undefined : json(home);
  });
  return asked;
}

const row = (name: string) => within(screen.getByRole('listitem', { name }));

describe('ReceiptsPage', () => {
  const downloads: string[] = [];

  beforeEach(() => {
    downloads.length = 0;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download);
    });
    URL.createObjectURL = vi.fn(() => 'blob:receipt');
    URL.revokeObjectURL = vi.fn();
    vi.mocked(drawPdf).mockImplementation(() => Promise.resolve(document.createElement('canvas')));
    // jsdom has the dialog element, but not its methods.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the receipts of every payment and downloads an old one', async () => {
    mockReceiptsBank();
    renderApp('/receipts', { loggedIn: true });

    expect(await screen.findByText(/Електроенергія, Вода/)).toBeInTheDocument();
    expect(row('Комунальні послуги').getByText(/1.576,34/)).toBeInTheDocument();
    expect(row('Газ').getByText(/Газмережа, 441/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Показати ще' }));
    expect(await screen.findByText(/За каву/)).toBeInTheDocument();
    await userEvent.click(row('Переказ на рахунок').getByRole('button', { name: 'Завантажити' }));

    await vi.waitFor(() => expect(downloads).toEqual(['R-2026-00000007.pdf']));
  });

  it('shows a receipt over the page and closes it', async () => {
    const asked = mockReceiptsBank();
    renderApp('/receipts', { loggedIn: true });

    await screen.findByText(/Газмережа, 441/);
    await userEvent.click(row('Газ').getByRole('button', { name: 'Переглянути' }));

    const viewer = within(screen.getByRole('dialog', { name: 'Газ' }));
    const paper = viewer.getByRole('region', { name: 'Квитанція' });
    await vi.waitFor(() => expect(paper.querySelector('canvas')).toBeInTheDocument());
    expect(asked).toContain('/payments/pay-2/receipt');

    // A plain wheel scrolls; with Ctrl it enlarges the receipt and not the page.
    const enlarged = () => paper.querySelector('canvas')?.parentElement?.style.width;
    expect(fireEvent.wheel(paper, { deltaY: -100 })).toBe(true);
    expect(enlarged()).toBe('');
    expect(fireEvent.wheel(paper, { deltaY: -100, ctrlKey: true })).toBe(false);
    expect(parseFloat(enlarged() ?? '')).toBeGreaterThan(110);
    fireEvent.wheel(paper, { deltaY: 1000, ctrlKey: true });
    expect(enlarged()).toBe('100%');

    await userEvent.click(viewer.getByRole('button', { name: 'Закрити' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers the download when the receipt cannot be shown', async () => {
    vi.mocked(drawPdf).mockRejectedValue(new Error('no canvas'));
    mockReceiptsBank();
    renderApp('/receipts', { loggedIn: true });

    await screen.findByText(/Газмережа, 441/);
    await userEvent.click(row('Газ').getByRole('button', { name: 'Переглянути' }));

    const viewer = within(screen.getByRole('dialog', { name: 'Газ' }));
    expect(await viewer.findByText(/Не вдалося показати квитанцію/)).toBeInTheDocument();
    expect(viewer.getByRole('button', { name: 'Завантажити квитанцію' })).toBeInTheDocument();
  });

  it('shows the receipts of one card, also a closed one, together with the kind', async () => {
    mockReceiptsBank();
    renderApp('/receipts', { loggedIn: true });

    expect(await screen.findByText(/Електроенергія, Вода/)).toBeInTheDocument();
    const card = await screen.findByRole('combobox', { name: 'Картка' });
    await userEvent.click(card);
    await userEvent.click(screen.getByRole('option', { name: 'Віртуальна картка •• 7310 · UAH · Закрита' }));

    expect(await screen.findByText(/Газмережа, 441/)).toBeInTheDocument();
    expect(screen.queryByText(/Електроенергія, Вода/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: 'Перекази' }));
    expect(await screen.findByText('Таких квитанцій ще немає.')).toBeInTheDocument();
    expect(card).toHaveTextContent('7310');

    await userEvent.click(card);
    await userEvent.click(screen.getByRole('option', { name: 'Усі картки' }));
    expect(await screen.findByText(/За каву/)).toBeInTheDocument();
  });

  it('filters by the kind of the payment', async () => {
    mockReceiptsBank();
    renderApp('/receipts?kind=TRANSFERS', { loggedIn: true });

    expect(await screen.findByText(/За каву/)).toBeInTheDocument();
    expect(screen.queryByText(/Газмережа/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: 'Податки' }));
    expect(await screen.findByText('Таких квитанцій ще немає.')).toBeInTheDocument();
  });
});
