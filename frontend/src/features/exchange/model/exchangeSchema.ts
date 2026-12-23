import { z } from 'zod';
import { parseAmountInput } from '@/shared/lib/amountInput';

/** The bank's limits of one exchange (ExchangeQuoteRequestDto). */
const EXCHANGE_MIN = 0.01;
const EXCHANGE_MAX = 1_000_000;

export const exchangeSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .transform(parseAmountInput)
    .pipe(
      z
        .number({ error: 'validation.amount' })
        .min(EXCHANGE_MIN, 'validation.exchangeRange')
        .max(EXCHANGE_MAX, 'validation.exchangeRange'),
    ),
});

/** What the field holds: the text as typed. */
export type ExchangeFormInput = z.input<typeof exchangeSchema>;

/** What the form hands over after validation: the amount as a number. */
export type ExchangeFormOutput = z.output<typeof exchangeSchema>;
