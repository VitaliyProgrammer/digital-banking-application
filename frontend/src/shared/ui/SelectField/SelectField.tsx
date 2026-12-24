import { useId, type Ref, type SelectHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';
import { ChevronIcon } from '../icons';
import styles from './SelectField.module.css';

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
  /** Shown until something is chosen; its value is "". Without it something is always chosen. */
  placeholder?: string;
  error?: string;
  ref?: Ref<HTMLSelectElement>;
}

/** The browser's own list in the frame of a text field: the keyboard and the phone's picker work as people expect. */
export function SelectField({ label, options, placeholder, error, ref, ...selectProps }: SelectFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.control}>
        <select
          ref={ref}
          id={id}
          className={cn(styles.select, Boolean(error) && styles.invalid)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? messageId : undefined}
          {...selectProps}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className={styles.chevron} aria-hidden="true">
          <ChevronIcon />
        </span>
      </div>
      {error && (
        <div id={messageId} className={styles.error}>
          {error}
        </div>
      )}
    </div>
  );
}
