import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatDayMonth, kyivToday, type CalendarDay } from './kyivTime';
import { useNow } from './useNow';

function sameDay(a: CalendarDay, b: CalendarDay): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

function yesterdayOf(day: CalendarDay): CalendarDay {
  const date = new Date(Date.UTC(day.year, day.month - 1, day.day - 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

/** The heading of a day in a list: "Сьогодні", "Вчора", "17 листопада"; the year only when it is not this one. */
export function useDayTitle(): (day: CalendarDay) => string {
  const { t } = useTranslation();
  const language = currentLanguage();
  const today = kyivToday(useNow());

  return (day) => {
    if (sameDay(day, today)) {
      return t('days.today');
    }
    if (sameDay(day, yesterdayOf(today))) {
      return t('days.yesterday');
    }
    const dayMonth = formatDayMonth(day, language);
    return day.year === today.year ? dayMonth : `${dayMonth} ${day.year}`;
  };
}
