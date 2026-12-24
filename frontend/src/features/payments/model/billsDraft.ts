import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import type { BillBatchRequest, Provider } from '../api/paymentsApi';
import type { BillsFormInput, BillsFormOutput, HomeService } from './billsSchema';

export function emptyBill(category: HomeService): BillsFormInput['bills'][number] {
  return { category, serviceName: '', company: '', amount: '' };
}

export function emptyBills(payer: { firstName: string; lastName: string }): BillsFormInput {
  return {
    lastName: payer.lastName,
    firstName: payer.firstName,
    city: '',
    address: '',
    apartment: '',
    accountNumber: '',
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

function sameName(one: string, other: string): boolean {
  return one.trim().toLowerCase() === other.trim().toLowerCase();
}

export function companiesOf(providers: Provider[], category: ProviderCategory): Provider[] {
  return providers.filter((provider) => provider.category === category && !provider.namedByClient);
}

/** A company from the bank's list, or the bank's entry for "any other" when the client typed one of their own. */
export function providerOf(
  providers: Provider[],
  category: ProviderCategory,
  company: string,
): Provider | undefined {
  return (
    companiesOf(providers, category).find(({ name }) => sameName(name, company)) ??
    providers.find((provider) => provider.category === category && provider.namedByClient)
  );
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
    ...(provider.namedByClient && { companyName: company }),
    ...(category === 'OTHER' && { serviceName }),
  };
}
