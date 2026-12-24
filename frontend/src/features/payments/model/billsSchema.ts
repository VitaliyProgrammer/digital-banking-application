import { z } from 'zod';
import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import { parseAmountInput } from '@/shared/lib/amountInput';
import { normalizeUaPhone } from '@/shared/lib/phone';

/** The bills of a home, in the order of the tiles. Mobile is not one of them: it has no address. */
export const HOME_SERVICES = [
  'ELECTRICITY',
  'WATER',
  'GAS',
  'HEATING',
  'INTERNET',
  'TV',
  'WASTE',
  'METERS',
  'OTHER',
] as const satisfies ProviderCategory[];

export type HomeService = (typeof HOME_SERVICES)[number];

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

const company = z.string().trim().min(1, 'validation.company').max(100, 'validation.tooLong');

const bill = z.discriminatedUnion('category', [
  z.object({
    category: z.enum(HOME_SERVICES).exclude(['OTHER']),
    serviceName: z.string(),
    company,
    amount: billAmountSchema,
  }),
  /** A service no list knows: the client names it too. */
  z.object({ category: z.literal('OTHER'), serviceName: text(60), company, amount: billAmountSchema }),
]);

export const billsSchema = z.object({
  lastName: text(100),
  firstName: text(100),
  city: text(100),
  address: text(200),
  /** Empty for a private house. */
  apartment: z.string().trim().max(20, 'validation.tooLong'),
  /** One for every service: the number of the home. */
  accountNumber: personalAccount,
  /** The chosen services, each at most once. */
  bills: z.array(bill).min(1),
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
