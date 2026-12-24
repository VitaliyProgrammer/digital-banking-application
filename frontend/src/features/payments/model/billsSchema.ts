import { z } from 'zod';
import { parseAmountInput } from '@/shared/lib/amountInput';
import { normalizeUaPhone } from '@/shared/lib/phone';

/** The bank's limits (BillBatchRequestDto). */
const BILL_MIN = 1;
const BILL_MAX = 50_000;
const ACCOUNT_NUMBER_MAX = 40;

const text = (max: number) => z.string().trim().min(1, 'validation.required').max(max, 'validation.tooLong');

export const billAmountSchema = z
  .string()
  .transform(parseAmountInput)
  .pipe(
    z
      .number({ error: 'validation.amount' })
      .min(BILL_MIN, 'validation.billRange')
      .max(BILL_MAX, 'validation.billRange'),
  );

const personalAccount = z
  .string()
  .transform((typed) => typed.replace(/\s/g, ''))
  .pipe(
    z
      .string()
      .max(ACCOUNT_NUMBER_MAX, 'validation.tooLong')
      .regex(/^[0-9A-Za-z-]+$/, 'validation.personalAccount'),
  );

const phoneNumber = z.string().transform((typed, context) => {
  const phone = normalizeUaPhone(typed);
  if (!phone) {
    context.addIssue({ code: 'custom', message: 'validation.phone' });
    return z.NEVER;
  }
  return phone;
});

/** An empty field is undefined, anything typed is checked by the schema. */
function optional<T>(schema: z.ZodType<T, string>) {
  return z.string().transform((typed, context): T | undefined => {
    if (typed.trim() === '') {
      return undefined;
    }
    const parsed = schema.safeParse(typed);
    if (!parsed.success) {
      context.addIssue({ code: 'custom', message: parsed.error.issues[0]?.message ?? 'validation.required' });
      return z.NEVER;
    }
    return parsed.data;
  });
}

const fields = z.object({
  lastName: text(100),
  firstName: text(100),
  city: text(100),
  address: text(200),
  /** One for every service except mobile, which knows its client by the phone number. */
  accountNumber: optional(personalAccount),
  phone: optional(phoneNumber),
  /** By provider id; a service left empty is not paid this time. */
  amounts: z.record(z.string(), optional(billAmountSchema)),
});

/** The numbers are needed only for what is being paid: the phone for mobile, the account for the rest. */
export function billsSchema(isMobile: (providerId: string) => boolean) {
  const paysFor = (amounts: Record<string, unknown> | undefined, mobile: boolean) =>
    Object.entries(amounts ?? {}).some(
      ([providerId, amount]) => amount !== undefined && isMobile(providerId) === mobile,
    );
  // Together with the errors of the other fields, not after they are fixed.
  const when = () => true;

  return fields
    .refine(({ accountNumber, amounts }) => accountNumber !== undefined || !paysFor(amounts, false), {
      path: ['accountNumber'],
      error: 'validation.required',
      when,
    })
    .refine(({ phone, amounts }) => phone !== undefined || !paysFor(amounts, true), {
      path: ['phone'],
      error: 'validation.required',
      when,
    });
}

export type BillsFormInput = z.input<typeof fields>;
export type BillsFormOutput = z.output<typeof fields>;
