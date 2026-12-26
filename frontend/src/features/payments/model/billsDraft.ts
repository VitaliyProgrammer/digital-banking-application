import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import type { BillBatchRequest, PaidCompany, PaidHome, Provider } from '../api/paymentsApi';
import type { BillsFormInput, BillsFormOutput, HomeService } from './billsSchema';

export function emptyBill(category: HomeService, company = ''): BillsFormInput['bills'][number] {
  return { category, serviceName: '', company, amount: '' };
}

/** No services yet; the home is the one paid for the last time. */
export function emptyBills(
  payer: { firstName: string; lastName: string },
  home: PaidHome | undefined,
): BillsFormInput {
  return {
    lastName: payer.lastName,
    firstName: payer.firstName,
    city: home?.city ?? '',
    address: home?.address ?? '',
    apartment: home?.apartment ?? '',
    accountNumber: home?.accountNumber ?? '',
    bills: [],
  };
}

/**
 * The next payment starts from the previous one. After a refusal only the refused bills are left, so what is already
 * paid cannot be paid again by accident; after a success all of them stay, but without the sums.
 */
export function nextBills(typed: BillsFormInput, refused: ProviderCategory[]): BillsFormInput {
  const bills =
    refused.length > 0
      ? typed.bills.filter(({ category }) => refused.includes(category))
      : typed.bills.map((bill) => ({ ...bill, amount: '' }));
  return { ...typed, bills };
}

/** The bank's entry for any company of this service: the client says which one. */
export function providerOf(providers: Provider[], category: ProviderCategory): Provider | undefined {
  return providers.find((provider) => provider.category === category && provider.namedByClient);
}

/** The names typed before for this service, the last one first, each once. */
export function savedNames(
  saved: PaidCompany[],
  category: ProviderCategory,
  field: 'companyName' | 'serviceName',
): string[] {
  return [
    ...new Set(saved.filter((item) => item.category === category).flatMap((item) => item[field] ?? [])),
  ];
}

export function toRequestBill(
  { category, serviceName, company, amount }: BillsFormOutput['bills'][number],
  provider: Provider,
  accountNumber: string,
): BillBatchRequest['bills'][number] {
  return {
    providerId: provider.id,
    accountNumber,
    amount,
    companyName: company,
    ...(category === 'OTHER' && { serviceName }),
  };
}
