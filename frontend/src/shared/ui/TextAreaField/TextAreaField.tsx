import { useId, type Ref, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';
import styles from './TextAreaField.module.css';

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

/** Text of several lines, in the frame of a text field. */
export function TextAreaField({ label, error, hint, ref, ...textAreaProps }: TextAreaFieldProps) {
  const id = useId();
  const message = error ?? hint;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <textarea
        ref={ref}
        id={id}
        className={cn(styles.area, Boolean(error) && styles.invalid)}
        aria-invalid={Boolean(error)}
        aria-describedby={message ? `${id}-message` : undefined}
        {...textAreaProps}
      />
      {message && (
        <div id={`${id}-message`} className={cn(styles.message, Boolean(error) && styles.error)}>
          {message}
        </div>
      )}
    </div>
  );
}
