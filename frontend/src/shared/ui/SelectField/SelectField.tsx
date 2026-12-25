import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { cn } from '@/shared/lib/cn';
import { useDismiss } from '@/shared/lib/useDismiss';
import { ChevronIcon } from '../icons';
import styles from './SelectField.module.css';

export interface SelectOption {
  value: string;
  label: string;
  /** What helps to choose, on the right of the list: a balance. */
  hint?: string;
}

interface SelectFieldProps {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** Shown while the value is none of the options. */
  placeholder?: string;
  error?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** One of a few options, in the frame of a text field. The focus stays on the button; the arrows move along the list. */
export function SelectField({
  label,
  options,
  value,
  onChange,
  onBlur,
  placeholder,
  error,
  ref,
}: SelectFieldProps) {
  const id = useId();
  const controlRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(controlRef, open, close);

  useEffect(() => {
    if (open && active >= 0) {
      // Optional: jsdom has no scrolling.
      document.getElementById(`${id}-${active}`)?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [open, active, id]);

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];

  const show = () => {
    setActive(Math.max(selectedIndex, 0));
    setOpen(true);
  };
  const choose = (option: SelectOption) => {
    onChange(option.value);
    close();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) {
      // Enter and Space open the list by themselves: they are a click on the button.
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        show();
      }
      return;
    }

    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };
    const next = moves[event.key];
    if (next !== undefined) {
      event.preventDefault();
      setActive(next);
    } else if ((event.key === 'Enter' || event.key === ' ') && options[active]) {
      event.preventDefault();
      choose(options[active]);
    }
  };

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div ref={controlRef} className={styles.control}>
        <button
          ref={ref}
          id={id}
          type="button"
          role="combobox"
          className={cn(styles.button, Boolean(error) && styles.invalid)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-message` : undefined}
          onClick={() => (open ? close() : show())}
          onKeyDown={onKeyDown}
          onBlur={() => {
            close();
            onBlur?.();
          }}
        >
          <span className={cn(styles.value, !selected && styles.placeholder)}>
            {selected?.label ?? placeholder}
          </span>
          <ChevronIcon className={cn(styles.chevron, open && styles.up)} />
        </button>

        {open && (
          <ul id={`${id}-list`} className={styles.list} role="listbox" aria-label={label}>
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-${index}`}
                role="option"
                aria-selected={option.value === value}
                className={cn(styles.option, index === active && styles.active)}
                // The press would take the focus from the button and close the list before the click.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                <span>{option.label}</span>
                {option.hint && <span className={styles.hint}>{option.hint}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <div id={`${id}-message`} className={styles.error}>
          {error}
        </div>
      )}
    </div>
  );
}
