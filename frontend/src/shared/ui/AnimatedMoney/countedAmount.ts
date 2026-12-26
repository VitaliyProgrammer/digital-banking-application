/**
 * What to show on the way from one amount to another; progress goes from 0 to 1.
 * Fast at first and slower at the end, always whole kopiykas, and exactly the bank's amount when it is over.
 */
export function countedAmount(from: number, to: number, progress: number): number {
  if (progress >= 1) {
    return to;
  }
  const eased = 1 - (1 - progress) ** 3;
  return Math.round((from + (to - from) * eased) * 100) / 100;
}
