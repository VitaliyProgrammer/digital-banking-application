import type { CalendarDay } from '@/shared/lib/kyivTime';

/** A month as the bank writes it: "2026-11". */
export type Month = Pick<CalendarDay, 'year' | 'month'>;

/** How far back the page goes, the current month included. */
const MONTHS_SHOWN = 12;

export function monthPeriod({ year, month }: Month): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

/** The current month first, then the eleven before it. */
export function cashbackMonths(today: Month): Month[] {
  return Array.from({ length: MONTHS_SHOWN }, (_, back) => {
    const index = today.year * 12 + (today.month - 1) - back;
    return { year: Math.floor(index / 12), month: (index % 12) + 1 };
  });
}
