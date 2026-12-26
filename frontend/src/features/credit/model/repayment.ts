import type { CalendarDay } from '@/shared/lib/kyivTime';
import type { CreditLine } from '../api/creditLineApi';

export type RepaymentKind = 'minimum' | 'interestFree' | 'all';

/** The sums worth repaying, the smallest first; two equal ones are the same sum, so the one that gives more is kept. */
export function repayments(line: CreditLine): { kind: RepaymentKind; amount: number }[] {
  const all: { kind: RepaymentKind; amount: number }[] = [
    { kind: 'minimum', amount: line.leftForMinimumPayment },
    { kind: 'interestFree', amount: line.leftToRepayInterestFree },
    { kind: 'all', amount: line.debt },
  ];
  return all.filter(
    ({ amount }, index) => amount > 0 && !all.slice(index + 1).some((later) => later.amount === amount),
  );
}

const DAY_MS = 86_400_000;

const dayNumber = ({ year, month, day }: CalendarDay) => Date.UTC(year, month - 1, day) / DAY_MS;

/** Calendar days from one day to another: 0 on the last day itself. */
export function daysUntil(from: CalendarDay, to: CalendarDay): number {
  return dayNumber(to) - dayNumber(from);
}
