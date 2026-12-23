import { z } from 'zod';
import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import { parseAmountInput } from '@/shared/lib/amountInput';
import { normalizeUaPhone } from '@/shared/lib/phone';

/** The bank's limits of one bill (BillPaymentRequestDto). */
const BILL_MIN = 1;
const BILL_MAX = 50_000;
export const ACCOUNT_NUMBER_MAX = 40;

const requiredText = z.string().trim().min(1, 'validation.required');

/** A mobile operator knows its client by the phone number, everybody else by a personal account. */
const phoneNumber = requiredText.transform((text, context) => {
  const phone = normalizeUaPhone(text);
  if (!phone) {
    context.addIssue({ code: 'custom', message: 'validation.phone' });
    return z.NEVER;
  }
  return phone;
});

const personalAccount = requiredText
  .transform((text) => text.replace(/\s/g, ''))
  .pipe(
    z
      .string()
      .max(ACCOUNT_NUMBER_MAX, 'validation.tooLong')
      .regex(/^[0-9A-Za-z-]+$/, 'validation.personalAccount'),
  );

export const billAmountSchema = requiredText
  .transform(parseAmountInput)
  .pipe(
    z
      .number({ error: 'validation.amount' })
      .min(BILL_MIN, 'validation.billRange')
      .max(BILL_MAX, 'validation.billRange'),
  );

export function billPaymentSchema(category: ProviderCategory) {
  return z.object({
    accountNumber: category === 'MOBILE' ? phoneNumber : personalAccount,
    amount: billAmountSchema,
  });
}

/** What the fields hold: the text as typed. */
export type BillPaymentFormInput = z.input<ReturnType<typeof billPaymentSchema>>;

/** What the form hands over: a normalised account number and the amount as a number. */
export type BillPaymentFormOutput = z.output<ReturnType<typeof billPaymentSchema>>;
