import type { Currency } from '@/shared/lib/money';

/** An amount that already looks like something in the jar: about the same worth in every currency. */
const HANDFUL: Record<Currency, number> = { UAH: 100, USD: 2.5, EUR: 2.5 };

const LOWEST = 0.16;
const HIGHEST = 0.9;

/**
 * How full the jar is drawn, 0 to 1. A picture of the balance, not a progress to a goal: on a logarithmic scale the
 * first hundred is as visible as the first hundred thousand, and the jar never looks overfilled.
 */
export function jarLevel(balance: number, currency: Currency): number {
  if (balance <= 0) {
    return 0;
  }
  const level = LOWEST + 0.25 * Math.log10(1 + balance / HANDFUL[currency]);
  return Math.min(level, HIGHEST);
}
