import type { Currency } from '@/shared/lib/money';

/** An amount worth a few notes: about the same in every currency. */
const HANDFUL: Record<Currency, number> = { UAH: 100, USD: 2.5, EUR: 2.5 };

/** The jar is drawn full with this many; there is still room for money, only not in the picture. */
export const FULL_JAR = 24;

/**
 * How many notes lie in the drawn jar. A picture of the balance, not a progress to a goal: on a logarithmic scale the
 * first hundred is as visible as the first hundred thousand.
 */
export function jarNotes(balance: number, currency: Currency): number {
  if (balance <= 0) {
    return 0;
  }
  return Math.min(Math.round(2 + 8 * Math.log10(1 + balance / HANDFUL[currency])), FULL_JAR);
}
