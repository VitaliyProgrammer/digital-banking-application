import { HOME_SERVICES, type BillsFormInput } from './billsSchema';

const EMPTY_BILL = { providerId: '', amount: '' };

export function emptyBills(payer: { firstName: string; lastName: string }): BillsFormInput {
  return {
    lastName: payer.lastName,
    firstName: payer.firstName,
    city: '',
    address: '',
    apartment: '',
    accountNumber: '',
    services: {
      ELECTRICITY: EMPTY_BILL,
      WATER: EMPTY_BILL,
      GAS: EMPTY_BILL,
      HEATING: EMPTY_BILL,
      INTERNET: EMPTY_BILL,
    },
  };
}

/**
 * The next payment starts from the previous one: the payer, the address and the companies stay. The sums stay only
 * for the refused bills, so what is already paid cannot be paid again by accident.
 */
export function nextBills(typed: BillsFormInput, refusedProviderIds: string[]): BillsFormInput {
  const services = { ...typed.services };
  HOME_SERVICES.forEach((category) => {
    const bill = services[category];
    services[category] = refusedProviderIds.includes(bill.providerId) ? bill : { ...bill, amount: '' };
  });
  return { ...typed, services };
}
