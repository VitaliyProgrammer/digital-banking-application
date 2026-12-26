import { useCallback, useRef, useState, type FocusEvent, type KeyboardEvent, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { dateToText, isIsoDate, textToDate } from '@/shared/lib/calendar';
import { isoDate, kyivToday, parseIsoDate, type CalendarDay } from '@/shared/lib/kyivTime';
import { useDismiss } from '@/shared/lib/useDismiss';
import { useNow } from '@/shared/lib/useNow';
import { CalendarIcon } from '../icons';
import { TextField } from '../TextField/TextField';
import { Calendar } from './Calendar';
import styles from './DateField.module.css';

interface DateFieldProps {
  label: string;
  /** "2024-03-15", or what is typed so far while it is not a date yet. */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

/** A day up to today: typed as 15.03.2024 or chosen in the bank's own calendar, alike in every browser and theme. */
export function DateField({ label, value, onChange, onBlur, error, ref }: DateFieldProps) {
  const { t } = useTranslation();
  const today = kyivToday(useNow());
  const fieldRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(fieldRef, open, close);

  const closeToButton = () => {
    close();
    buttonRef.current?.focus();
  };
  const choose = (day: CalendarDay) => {
    onChange(isoDate(day));
    closeToButton();
  };

  const onFieldBlur = (event: FocusEvent) => {
    // Null when the press is on an empty place of the calendar: it stays open.
    if (event.relatedTarget && !fieldRef.current?.contains(event.relatedTarget)) {
      close();
    }
  };
  const onCalendarKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      closeToButton();
    }
  };

  return (
    <div ref={fieldRef} className={styles.field} onBlur={onFieldBlur}>
      <TextField
        ref={ref}
        label={label}
        inputMode="numeric"
        autoComplete="off"
        placeholder={t('common.calendar.placeholder')}
        value={dateToText(value)}
        onChange={(event) => onChange(textToDate(event.target.value))}
        onBlur={onBlur}
        error={error}
        endAdornment={
          <button
            ref={buttonRef}
            type="button"
            className={styles.button}
            aria-label={t('common.calendar.open')}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <CalendarIcon />
          </button>
        }
      />
      {open && (
        <div className={styles.popover} role="dialog" aria-label={label} onKeyDown={onCalendarKeyDown}>
          <Calendar value={isIsoDate(value) ? parseIsoDate(value) : null} today={today} onChoose={choose} />
        </div>
      )}
    </div>
  );
}
