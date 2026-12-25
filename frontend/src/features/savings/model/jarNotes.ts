import type { Currency } from '@/shared/lib/money';

/** From this balance on the jar is drawn full: about the same money in every currency. */
const FULL_FROM: Record<Currency, number> = { UAH: 15_000, USD: 400, EUR: 400 };

/** From these amounts on a deposit is one step bigger: round sums, about the same in every currency. */
const DEPOSIT_STEPS: Record<Currency, number[]> = {
  UAH: [100, 500, 1_000, 5_000, 20_000],
  USD: [2, 10, 25, 100, 500],
  EUR: [2, 10, 25, 100, 500],
};
/** Notes thrown in for a deposit below the first step, below the second one, and so on. */
const NOTES_OF_STEP = [2, 4, 7, 11, 16, 22];

/** The jar is drawn full with this many; there is still room for money, only not in the picture. */
export const FULL_JAR = 34;

/**
 * How many notes lie in the drawn jar. A picture of the balance, not a progress to a goal. The square root makes the
 * first small deposits visible too, and the pile grows by about as many notes as a deposit throws in.
 */
export function jarNotes(balance: number, currency: Currency): number {
  if (balance <= 0) {
    return 0;
  }
  return Math.min(Math.ceil(FULL_JAR * Math.sqrt(balance / FULL_FROM[currency])), FULL_JAR);
}

/** How many notes fly into the jar with a deposit. It depends on the amount only, not on how full the jar is. */
export function depositNotes(amount: number, currency: Currency): number {
  // The amount is a difference of two balances, so 500 may come as 499.99999999.
  const exact = Math.round(amount * 100) / 100;
  const step = DEPOSIT_STEPS[currency].filter((from) => exact >= from).length;
  return NOTES_OF_STEP[step] ?? 0;
}
