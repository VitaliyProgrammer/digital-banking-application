import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { addDays, addMonths, isAfter, weekdayNames, weekdayOf } from '@/shared/lib/calendar';
import { cn } from '@/shared/lib/cn';
import { formatDayMonth, isoDate, lastDayOfMonth, monthName, type CalendarDay } from '@/shared/lib/kyivTime';
import { ChevronIcon } from '../icons';
import styles from './Calendar.module.css';

type View = 'days' | 'months' | 'years';

const YEARS_ON_PAGE = 12;

/** How many months one press of an arrow in the header turns over. */
const PAGE_MONTHS: Record<View, number> = { days: 1, months: 12, years: 12 * YEARS_ON_PAGE };

interface Cell {
  day: CalendarDay;
  text: string;
  label?: string;
  chosen: boolean;
  today: boolean;
}

interface CalendarProps {
  value: CalendarDay | null;
  /** Today, which is also the last day that can be chosen. */
  today: CalendarDay;
  onChoose: (day: CalendarDay) => void;
}

/**
 * A month of days. A press on its name leads to the years, then to the months, so a date of many years ago takes
 * a few presses. The arrow keys move along the cells, Page Up and Page Down turn the pages.
 */
export function Calendar({ value, today, onChoose }: CalendarProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const [view, setView] = useState<View>('days');
  const [cursor, setCursor] = useState(value && !isAfter(value, today) ? value : today);
  const cursorRef = useRef<HTMLButtonElement>(null);
  // The keys move the focus with the cursor; a press on the header leaves it on the header.
  const [focusMoves, setFocusMoves] = useState(1);

  useEffect(() => {
    cursorRef.current?.focus({ preventScroll: true });
  }, [focusMoves]);

  const goTo = (day: CalendarDay) => setCursor(isAfter(day, today) ? today : day);
  const showView = (next: View) => {
    setView(next);
    setFocusMoves((moves) => moves + 1);
  };

  const monthTitle = (month: number) => {
    const name = monthName(month, language);
    return name.charAt(0).toUpperCase() + name.slice(1);
  };
  // The pages of years end with the current one: nobody needs the years to come.
  const pagesBack = Math.floor((today.year - cursor.year) / YEARS_ON_PAGE);
  const lastYear = today.year - pagesBack * YEARS_ON_PAGE;
  const firstYear = lastYear - YEARS_ON_PAGE + 1;

  const cells: Record<View, () => Cell[]> = {
    days: () =>
      Array.from({ length: lastDayOfMonth(cursor.year, cursor.month) }, (_, index) => {
        const day = { ...cursor, day: index + 1 };
        return {
          day,
          text: String(day.day),
          label: `${formatDayMonth(day, language)} ${day.year}`,
          chosen: value !== null && isoDate(day) === isoDate(value),
          today: isoDate(day) === isoDate(today),
        };
      }),
    months: () =>
      Array.from({ length: 12 }, (_, index) => ({
        day: addMonths(cursor, index + 1 - cursor.month),
        text: monthTitle(index + 1),
        chosen: value?.year === cursor.year && value.month === index + 1,
        today: today.year === cursor.year && today.month === index + 1,
      })),
    years: () =>
      Array.from({ length: YEARS_ON_PAGE }, (_, index) => ({
        day: addMonths(cursor, (firstYear + index - cursor.year) * 12),
        text: String(firstYear + index),
        chosen: value?.year === firstYear + index,
        today: today.year === firstYear + index,
      })),
  };

  /** A month or a year that has begun can be opened, even when the cursor's day in it is still to come. */
  const starts = (day: CalendarDay): CalendarDay =>
    view === 'days' ? day : { year: day.year, month: view === 'years' ? 1 : day.month, day: 1 };

  const isCursor = ({ day }: Cell) =>
    day.year === cursor.year &&
    (view === 'years' || day.month === cursor.month) &&
    (view !== 'days' || day.day === cursor.day);

  const choose = (day: CalendarDay) => {
    if (view === 'days') {
      onChoose(day);
      return;
    }
    goTo(day);
    showView(view === 'years' ? 'months' : 'days');
  };

  const move = (steps: number) =>
    view === 'days' ? addDays(cursor, steps) : addMonths(cursor, view === 'months' ? steps : steps * 12);

  const onKeyDown = (event: KeyboardEvent) => {
    const row = view === 'days' ? 7 : 3;
    const moves: Record<string, () => CalendarDay> = {
      ArrowLeft: () => move(-1),
      ArrowRight: () => move(1),
      ArrowUp: () => move(-row),
      ArrowDown: () => move(row),
      PageUp: () => addMonths(cursor, -PAGE_MONTHS[view]),
      PageDown: () => addMonths(cursor, PAGE_MONTHS[view]),
    };
    const target = moves[event.key];
    if (target) {
      event.preventDefault();
      goTo(target());
      setFocusMoves((count) => count + 1);
    }
  };

  const title = {
    days: `${monthTitle(cursor.month)} ${cursor.year}`,
    months: String(cursor.year),
    years: `${firstYear} – ${lastYear}`,
  }[view];
  const isLastPage = {
    days: cursor.year === today.year && cursor.month === today.month,
    months: cursor.year === today.year,
    years: pagesBack === 0,
  }[view];

  return (
    <div className={styles.calendar}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.arrow}
          aria-label={t('common.calendar.previous')}
          onClick={() => goTo(addMonths(cursor, -PAGE_MONTHS[view]))}
        >
          <ChevronIcon className={styles.left} />
        </button>
        {view === 'years' ? (
          <span className={styles.title}>{title}</span>
        ) : (
          <button
            type="button"
            className={cn(styles.title, styles.titleButton)}
            aria-label={`${title}. ${t('common.calendar.chooseYear')}`}
            onClick={() => showView('years')}
          >
            {title}
            <ChevronIcon className={styles.down} />
          </button>
        )}
        <button
          type="button"
          className={styles.arrow}
          aria-label={t('common.calendar.next')}
          disabled={isLastPage}
          onClick={() => goTo(addMonths(cursor, PAGE_MONTHS[view]))}
        >
          <ChevronIcon className={styles.right} />
        </button>
      </div>

      {view === 'days' && (
        <div className={styles.weekdays} aria-hidden="true">
          {weekdayNames(language).map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
      )}

      <div className={cn(styles.cells, view !== 'days' && styles.wide)} onKeyDown={onKeyDown}>
        {cells[view]().map((cell, index) => (
          <button
            key={cell.text}
            ref={isCursor(cell) ? cursorRef : undefined}
            type="button"
            className={cn(styles.cell, cell.today && styles.today, cell.chosen && styles.chosen)}
            // The first day stands under its weekday, the others follow it.
            style={view === 'days' && index === 0 ? { gridColumnStart: weekdayOf(cell.day) + 1 } : undefined}
            tabIndex={isCursor(cell) ? 0 : -1}
            aria-label={cell.label}
            aria-pressed={cell.chosen}
            aria-current={cell.today ? 'date' : undefined}
            disabled={isAfter(starts(cell.day), today)}
            onClick={() => choose(cell.day)}
          >
            {cell.text}
          </button>
        ))}
      </div>
    </div>
  );
}
