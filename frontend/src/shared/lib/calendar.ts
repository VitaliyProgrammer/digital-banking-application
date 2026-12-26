import type { Language } from '@/shared/i18n/i18n';
import { isoDate, lastDayOfMonth, parseIsoDate, type CalendarDay } from './kyivTime';

const MONDAY_2024 = Date.UTC(2024, 0, 1);
const DAY_MS = 86_400_000;

/** Whether the text is a day that exists: "2024-02-30" is not. */
export function isIsoDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }
  const { year, month, day } = parseIsoDate(text);
  return year >= 1900 && month >= 1 && month <= 12 && day >= 1 && day <= lastDayOfMonth(year, month);
}

export function addDays({ year, month, day }: CalendarDay, days: number): CalendarDay {
  return parseIsoDate(new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10));
}

/** The same day of another month, or its last day: a month after 31 January is 28 or 29 February. */
export function addMonths({ year, month, day }: CalendarDay, months: number): CalendarDay {
  const index = year * 12 + (month - 1) + months;
  const target = { year: Math.floor(index / 12), month: (index % 12) + 1 };
  return { ...target, day: Math.min(day, lastDayOfMonth(target.year, target.month)) };
}

/** 0 for Monday … 6 for Sunday. */
export function weekdayOf({ year, month, day }: CalendarDay): number {
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
}

/** "пн", "вт"… / "Mon", "Tue"…, from Monday. */
export function weekdayNames(language: Language): string[] {
  const format = new Intl.DateTimeFormat(language === 'uk' ? 'uk-UA' : 'en-GB', {
    weekday: 'short',
    timeZone: 'UTC',
  });
  return Array.from({ length: 7 }, (_, index) => format.format(MONDAY_2024 + index * DAY_MS));
}

/** What a date field shows: "15.03.2024" for a full date, and the text as typed until it is one. */
export function dateToText(value: string): string {
  return isIsoDate(value) ? value.split('-').reverse().join('.') : value;
}

/** What was typed, with the dots put in: an ISO date as soon as it is a real one, the text itself until then. */
export function textToDate(text: string): string {
  if (isIsoDate(text.trim())) {
    return text.trim();
  }
  const digits = text
    // "5.3." means the 05.03.
    .replace(/^(\d)[./-]/, '0$1.')
    .replace(/^(\d{2})[./-](\d)[./-]/, '$1.0$2.')
    .replace(/\D/g, '')
    .slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean);
  const iso = [...parts].reverse().join('-');
  return isIsoDate(iso) ? iso : parts.join('.');
}

export function isAfter(a: CalendarDay, b: CalendarDay): boolean {
  return isoDate(a) > isoDate(b);
}
