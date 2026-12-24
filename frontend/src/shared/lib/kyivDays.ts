import { isoDate, kyivDayOf, type CalendarDay } from './kyivTime';

export interface KyivDay<Entry> {
  /** "2026-11-17", in Kyiv time. */
  key: string;
  day: CalendarDay;
  entries: Entry[];
}

/** Splits a list, newest first, into Kyiv days, as a paper statement does. */
export function groupByKyivDay<Entry>(entries: Entry[], timeOf: (entry: Entry) => string): KyivDay<Entry>[] {
  const days: KyivDay<Entry>[] = [];

  for (const entry of entries) {
    const day = kyivDayOf(new Date(timeOf(entry)));
    const key = isoDate(day);
    const last = days.at(-1);

    if (last?.key === key) {
      last.entries.push(entry);
    } else {
      days.push({ key, day, entries: [entry] });
    }
  }

  return days;
}
