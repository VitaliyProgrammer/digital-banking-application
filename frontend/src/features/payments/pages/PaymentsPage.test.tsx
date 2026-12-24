import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { json, mockFetch, problem } from '@/test/fetchMock';
import { CARDS, homeAnswer } from '@/test/homeFixtures';
import { renderApp, TEST_USER } from '@/test/renderApp';

const PROVIDERS = [
  { id: 'prov-power', code: 'city-power', name: 'Міське світло', category: 'ELECTRICITY' },
  { id: 'prov-power-2', code: 'home-energy', name: 'ЕнергоДім', category: 'ELECTRICITY' },
  { id: 'prov-water', code: 'city-water', name: 'Міська вода', category: 'WATER' },
  { id: 'prov-gas', code: 'gas-network', name: 'Газмережа', category: 'GAS' },
  { id: 'prov-heat', code: 'heat-supply', name: 'Теплопостач', category: 'HEATING' },
  { id: 'prov-net', code: 'fiber-net', name: 'ОптикаНет', category: 'INTERNET' },
  { id: 'prov-tv', code: 'city-tv', name: 'Міське телебачення', category: 'TV' },
  { id: 'prov-waste', code: 'clean-city', name: 'Чисте місто', category: 'WASTE' },
  { id: 'prov-meters', code: 'meter-service', name: 'Сервіс лічильників', category: 'METERS' },
  { id: 'prov-other', code: 'other-uah', name: 'Інше підприємство', category: 'OTHER' },
  { id: 'prov-mobile', code: 'mobile-one', name: 'Мобільний Один', category: 'MOBILE' },
  { id: 'prov-power-eur', code: 'euro-strom', name: 'Euro Strom', category: 'ELECTRICITY', currency: 'EUR' },
].map((provider) => ({ currency: 'UAH', ...provider }));

const TWO_CARDS = [
  ...CARDS,
  { ...CARDS[0], id: 'card-2', type: 'VIRTUAL', maskedNumber: '**** **** **** 7311' },
  { ...CARDS[0], id: 'card-3', type: 'STUDENT', status: 'BLOCKED', maskedNumber: '**** **** **** 9000' },
  { ...CARDS[0], id: 'card-eur', accountId: 'acc-eur', type: 'STUDENT', maskedNumber: '**** **** **** 5005' },
];

interface SentBatch {
  fromCardId: string;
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
    failureReason: status === 'FAILED' ? 'Особовий рахунок не знайдено' : null,
  });

  mockFetch(({ url, method, body, headers }) => {
    if (url === '/users/me') return json(TEST_USER);
    if (url === '/cards') return json(TWO_CARDS);
    if (url === '/bill-payments/providers') return json(PROVIDERS);
    if (url.startsWith('/bill-payments/fee?')) {
      const amount = Number(new URLSearchParams(url.split('?')[1]).get('amount'));
      return json({ currency: 'UAH', amount, fee: 1, total: amount + 1 });
    }
    if (url === '/bill-payments' && method === 'POST') {
      sent.push({ body, key: headers.get('Idempotency-Key') });
      const bill = body as SentBatch['bills'][number];
      amounts.set(bill.providerId, bill.amount);
      return json(payment(bill.providerId, 'PROCESSING'), 202);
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

async function type(label: string, text: string) {
  await userEvent.type(screen.getByLabelText(label), text);
}

async function fillHome() {
  await screen.findByLabelText('Місто');
  await type('Місто', 'Львів');
  await type('Вулиця і будинок', 'вул. Зелена, 5');
  await type('Квартира', '12');
  await type('Особовий рахунок', '4410 012 345');
}

const service = (name: string) => within(screen.getByRole('group', { name }));

async function fillBill(name: string, company: string, amount: string) {
  await userEvent.selectOptions(service(name).getByLabelText('Підприємство'), company);
  await userEvent.type(service(name).getByLabelText('Сума'), amount);
}

const pay = () => userEvent.click(screen.getByRole('button', { name: 'Оплатити все разом' }));

describe('PaymentsPage', () => {
  it('pays all the services with the chosen card, the address and the account typed one time', async () => {
    const bank = mockBillsBank();
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    // The name comes from the profile; mobile has its own form.
    expect(screen.getByLabelText('Прізвище')).toHaveValue('Петренко');
    expect(screen.queryByRole('group', { name: 'Мобільний' })).not.toBeInTheDocument();
    // The universal card is offered first, a blocked one is not offered.
    expect(screen.getByRole('radio', { name: /2048/ })).toBeChecked();
    expect(screen.queryByRole('radio', { name: /9000/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: /7311/ }));

    await fillBill('Електроенергія', 'ЕнергоДім', '100');
    await fillBill('Вода', 'Міська вода', '100');
    await fillBill('Газ', 'Газмережа', '100');
    await fillBill('Опалення', 'Теплопостач', '100');
    await fillBill('Інтернет', 'ОптикаНет', '100');
    await fillBill('Телебачення', 'Міське телебачення', '100');
    await fillBill('Вивіз сміття', 'Чисте місто', '100');
    await fillBill('Обслуговування лічильників', 'Сервіс лічильників', '100');
    expect(await screen.findByText(/^808,00\s₴$/)).toBeInTheDocument();
    await pay();

    expect(await screen.findByText('Усі послуги оплачено')).toBeInTheDocument();
    expect(screen.getByText('Петренко Іван')).toBeInTheDocument();
    expect(screen.getByText('Львів, вул. Зелена, 5, кв. 12')).toBeInTheDocument();
    expect(screen.getByText(/7311/)).toBeInTheDocument();
    expect(screen.getAllByText(/оплачено$/, { selector: 'li span' })).toHaveLength(8);
    expect(bank.sent).toHaveLength(1);
    expect(bank.sent[0]?.key).toMatch(/^[0-9a-f-]{36}$/);
    expect(bank.sent[0]?.body).toEqual({
      lastName: 'Петренко',
      firstName: 'Іван',
      city: 'Львів',
      address: 'вул. Зелена, 5',
      apartment: '12',
      fromCardId: 'card-2',
      bills: [
        'prov-power-2',
        'prov-water',
        'prov-gas',
        'prov-heat',
        'prov-net',
        'prov-tv',
        'prov-waste',
        'prov-meters',
      ].map((providerId) => ({ providerId, accountNumber: '4410012345', amount: 100 })),
    });
  });

  it('pays a service missing from the list under the names the client gives', async () => {
    const bank = mockBillsBank();
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await userEvent.type(service('Інша послуга').getByLabelText('Сума'), '450');
    await pay();
    await vi.waitFor(() =>
      expect(service('Інша послуга').getByLabelText('За що платите')).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(service('Інша послуга').getByLabelText('Кому')).toHaveAttribute('aria-invalid', 'true');
    expect(bank.sent).toHaveLength(0);

    await userEvent.type(service('Інша послуга').getByLabelText('За що платите'), 'Охорона');
    await userEvent.type(service('Інша послуга').getByLabelText('Кому'), 'ТОВ Щит');
    await pay();

    expect(await screen.findByText('Усі послуги оплачено')).toBeInTheDocument();
    expect(screen.getByText('Охорона')).toBeInTheDocument();
    expect(screen.getByText(/ТОВ Щит, 4410012345/)).toBeInTheDocument();
    expect((bank.sent[0]?.body as SentBatch).bills).toEqual([
      {
        providerId: 'prov-other',
        accountNumber: '4410012345',
        amount: 450,
        serviceName: 'Охорона',
        companyName: 'ТОВ Щит',
      },
    ]);
  });

  it('offers the companies of the card’s currency and keeps what is typed when the card changes', async () => {
    const bank = mockBillsBank();
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await fillBill('Електроенергія', 'Міське світло', '50');
    await userEvent.click(screen.getByRole('radio', { name: /5005/ }));

    expect(screen.getByLabelText('Місто')).toHaveValue('Львів');
    expect(service('Електроенергія').getByLabelText('Підприємство')).toHaveValue('');
    expect(service('Електроенергія').getByLabelText('Сума')).toHaveValue('50');
    await userEvent.selectOptions(service('Електроенергія').getByLabelText('Підприємство'), 'Euro Strom');
    await pay();

    expect(await screen.findByText('Усі послуги оплачено')).toBeInTheDocument();
    expect(bank.sent[0]?.body).toMatchObject({
      fromCardId: 'card-eur',
      bills: [{ providerId: 'prov-power-eur', accountNumber: '4410012345', amount: 50 }],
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
    await fillBill('Вода', 'Міська вода', '120');
    await fillBill('Газ', 'Газмережа', '300,50');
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

  it('asks for the company of a service that has a sum', async () => {
    const bank = mockBillsBank();
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await userEvent.type(service('Вода').getByLabelText('Сума'), '120');
    await pay();

    expect(await screen.findByText('Оберіть підприємство')).toBeInTheDocument();
    expect(service('Вода').getByLabelText('Підприємство')).toHaveAttribute('aria-invalid', 'true');
    expect(service('Газ').getByLabelText('Підприємство')).toHaveAttribute('aria-invalid', 'false');
    expect(bank.sent).toHaveLength(0);
  });

  it('says why a service was refused and offers to pay only that one again', async () => {
    mockBillsBank({ refused: ['prov-power'] });
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await fillBill('Електроенергія', 'Міське світло', '300');
    await fillBill('Вода', 'Міська вода', '120');
    await pay();

    expect(await screen.findByText('Частину послуг не оплачено')).toBeInTheDocument();
    expect(screen.getByText('Особовий рахунок не знайдено')).toBeInTheDocument();
    // The big amount and the line of the water: the refused 300 is not counted.
    expect(screen.getAllByText(/^120,00\s₴$/)).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Завантажити квитанцію' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Виправити і спробувати ще раз' }));

    expect(screen.getByLabelText('Місто')).toHaveValue('Львів');
    expect(service('Електроенергія').getByLabelText('Сума')).toHaveValue('300');
    expect(service('Вода').getByLabelText('Сума')).toHaveValue('');
  });

  it('shows what the bank says when there is not enough money, and keeps the form', async () => {
    mockBillsBank({ refuseWith: problem(409, 'insufficient-funds', 'Недостатньо коштів на рахунку') });
    renderApp('/payments', { loggedIn: true });

    await fillHome();
    await fillBill('Вода', 'Міська вода', '120');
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

  it('tops up a phone in a form of its own, without an address', async () => {
    const bank = mockBillsBank();
    renderApp('/payments?card=card-2', { loggedIn: true });

    await userEvent.click(await screen.findByRole('radio', { name: 'Мобільний' }));
    expect(screen.queryByLabelText('Місто')).not.toBeInTheDocument();
    // The card chosen before stays chosen.
    expect(screen.getByRole('radio', { name: /7311/ })).toBeChecked();
    await userEvent.selectOptions(screen.getByLabelText('Оператор'), 'Мобільний Один');
    await type('Номер телефону', '0671234567');
    await type('Сума', '200');
    await userEvent.click(screen.getByRole('button', { name: 'Поповнити' }));

    expect(await screen.findByText('Телефон поповнено')).toBeInTheDocument();
    expect(screen.getByText('+380 67 123 45 67')).toBeInTheDocument();
    expect(bank.sent[0]?.body).toEqual({
      providerId: 'prov-mobile',
      accountNumber: '380671234567',
      fromCardId: 'card-2',
      amount: 200,
    });
  });
});
