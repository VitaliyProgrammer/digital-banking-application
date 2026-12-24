import { z } from 'zod';
import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import { parseAmountInput } from '@/shared/lib/amountInput';
import { normalizeUaPhone } from '@/shared/lib/phone';

/** The bills of a home, in the order of the form. Mobile is not one of them: it has no address. */
export const HOME_SERVICES = ['ELECTRICITY', 'WATER', 'GAS', 'HEATING', 'INTERNET'] as const;

export type HomeService = Exclude<ProviderCategory, 'MOBILE'>;

/** The bank's limits (BillBatchRequestDto). */
const BILL_MIN = 1;
const BILL_MAX = 50_000;
const ACCOUNT_NUMBER_MAX = 40;

const requiredText = z.string().trim().min(1, 'validation.required');
const text = (max: number) => requiredText.max(max, 'validation.tooLong');

export const billAmountSchema = requiredText
  .transform(parseAmountInput)
  .pipe(
    z
      .number({ error: 'validation.amount' })
      .min(BILL_MIN, 'validation.billRange')
      .max(BILL_MAX, 'validation.billRange'),
  );

const personalAccount = requiredText
  .transform((typed) => typed.replace(/\s/g, ''))
  .pipe(
    z
      .string()
      .max(ACCOUNT_NUMBER_MAX, 'validation.tooLong')
      .regex(/^[0-9A-Za-z-]+$/, 'validation.personalAccount'),
  );

const billSchema = z.object({
  providerId: z.string().min(1, 'validation.provider'),
  amount: billAmountSchema,
});

/** A service without a sum is not paid this time, whatever else is filled in. */
const optionalBill = z.object({ providerId: z.string(), amount: z.string() }).transform((typed, context) => {
  if (typed.amount.trim() === '') {
    return undefined;
  }
  const bill = billSchema.safeParse(typed);
  if (!bill.success) {
    bill.error.issues.forEach(({ path, message }) => context.addIssue({ code: 'custom', path, message }));
    return z.NEVER;
  }
  return bill.data;
});

export const billsSchema = z.object({
  lastName: text(100),
  firstName: text(100),
  city: text(100),
  address: text(200),
  /** Empty for a private house. */
  apartment: z.string().trim().max(20, 'validation.tooLong'),
  /** One for every service: the number of the home. */
  accountNumber: personalAccount,
  services: z.record(z.enum(HOME_SERVICES), optionalBill),
});

export type BillsFormInput = z.input<typeof billsSchema>;
export type BillsFormOutput = z.output<typeof billsSchema>;

/** A mobile operator knows its client by the phone number. */
export const mobileSchema = z.object({
  providerId: z.string().min(1, 'validation.provider'),
  phone: requiredText.transform((typed, context) => {
    const phone = normalizeUaPhone(typed);
    if (!phone) {
      context.addIssue({ code: 'custom', message: 'validation.phone' });
      return z.NEVER;
    }
    return phone;
  }),
  amount: billAmountSchema,
});

export type MobileFormInput = z.input<typeof mobileSchema>;
export type MobileFormOutput = z.output<typeof mobileSchema>;
