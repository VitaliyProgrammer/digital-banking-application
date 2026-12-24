import { useId, useState, type KeyboardEvent, type Ref } from 'react';
import { cn } from '@/shared/lib/cn';
import { ChevronIcon } from '../icons';
import styles from './ComboField.module.css';

interface ComboFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** Suggestions only: any other text is a valid value too. */
  options: string[];
  placeholder?: string;
  maxLength?: number;
  error?: string;
  hint?: string;
  ref?: Ref<HTMLInputElement>;
}

/** A text field with a list under it: choose what is there or type your own. */
export function ComboField({
  label,
  value,
  onChange,
  onBlur,
  options,
  placeholder,
  maxLength,
  error,
  hint,
  ref,
}: ComboFieldProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const typed = value.trim().toLowerCase();
  // With a choice already made the whole list is shown, otherwise the client could not change it.
  const chosen = options.some((option) => option.toLowerCase() === typed);
  const shown = chosen ? options : options.filter((option) => option.toLowerCase().includes(typed));
  const expanded = open && shown.length > 0;
  const message = error ?? hint;

  const close = () => {
    setOpen(false);
    setActive(-1);
  };
  const choose = (option: string) => {
    onChange(option);
    close();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive(
        (current) => (Math.max(current, step === 1 ? -1 : 0) + step + shown.length) % shown.length || 0,
      );
    } else if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      close();
    } else if (event.key === 'Enter' && expanded && shown[active] !== undefined) {
      event.preventDefault();
      choose(shown[active]);
    }
  };

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.control}>
        <input
          ref={ref}
          id={id}
          role="combobox"
          className={cn(styles.input, Boolean(error) && styles.invalid)}
          autoComplete="off"
          placeholder={placeholder}
          maxLength={maxLength}
          value={value}
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? `${id}-message` : undefined}
          onChange={(event) => {
            onChange(event.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            close();
            onBlur?.();
          }}
        />
        {options.length > 0 && (
          <span className={cn(styles.chevron, expanded && styles.up)} aria-hidden="true">
            <ChevronIcon />
          </span>
        )}
        {expanded && (
          <ul id={`${id}-list`} className={styles.list} role="listbox" aria-label={label}>
            {shown.map((option, index) => (
              <li
                key={option}
                id={`${id}-${index}`}
                role="option"
                aria-selected={option.toLowerCase() === typed}
                className={cn(styles.option, index === active && styles.active)}
                // The press would take the focus from the field and close the list before the click.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                {option}
              </li>
            ))}
          </ul>
        )}
      </div>
      {message && (
        <div id={`${id}-message`} className={cn(styles.message, Boolean(error) && styles.error)}>
          {message}
        </div>
      )}
    </div>
  );
}
