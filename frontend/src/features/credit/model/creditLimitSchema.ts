import { z } from 'zod';
import { parseAmountInput } from '@/shared/lib/amountInput';

/** The bank's limits of one application (CreditApplicationRequestDto). */
export const CREDIT_LIMIT_MIN = 500;
export const CREDIT_LIMIT_MAX = 100_000;

export const creditLimitSchema = z.object({
  requestedLimit: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .transform(parseAmountInput)
    .pipe(
      z
        .number({ error: 'validation.amount' })
        .min(CREDIT_LIMIT_MIN, 'validation.creditLimitRange')
        .max(CREDIT_LIMIT_MAX, 'validation.creditLimitRange'),
    ),
});

export type CreditLimitFormInput = z.input<typeof creditLimitSchema>;
export type CreditLimitFormOutput = z.output<typeof creditLimitSchema>;
