import { CheckIcon } from '../icons';
import styles from './GlassCheck.module.css';

/** The mark in the corner of a chosen tile or card: a drop of glass in the colour of the theme. */
export function GlassCheck() {
  return (
    <span className={styles.check} aria-hidden="true">
      <CheckIcon size={14} />
    </span>
  );
}
