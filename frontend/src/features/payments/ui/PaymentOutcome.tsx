import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { CheckIcon, ClockIcon, CrossIcon } from '@/shared/ui/icons';
import styles from './PaymentOutcome.module.css';

type OutcomeTone = 'success' | 'waiting' | 'failure';

export interface PaymentFact {
  label: string;
  value: ReactNode;
  /** Account and card numbers are printed in the bank's mono. */
  mono?: boolean;
}

interface PaymentOutcomeProps {
  tone: OutcomeTone;
  title: string;
  amount: string;
  /** What the client should know about this result, e.g. that the money came back. */
  note?: string;
  facts: PaymentFact[];
  /** The buttons under the receipt: what to do next. */
  children: ReactNode;
}

const ICONS: Record<OutcomeTone, ReactNode> = {
  success: <CheckIcon size={26} />,
  waiting: <ClockIcon size={26} />,
  failure: <CrossIcon size={26} />,
};

/** What the bank did with a payment, the way a receipt reads: the result, the amount and the facts. */
export function PaymentOutcome({ tone, title, amount, note, facts, children }: PaymentOutcomeProps) {
  return (
    <div className={styles.done}>
      <div className={styles.head} role="status">
        <span className={cn(styles.icon, styles[tone])}>{ICONS[tone]}</span>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.amount}>{amount}</p>
        {note && <p className={styles.note}>{note}</p>}
      </div>

      <dl className={styles.facts}>
        {facts.map(({ label, value, mono }) => (
          <div key={label} className={styles.fact}>
            <dt>{label}</dt>
            <dd className={cn(mono && styles.mono)}>{value}</dd>
          </div>
        ))}
      </dl>

      {children}
    </div>
  );
}

export function PaymentOutcomeButtons({ children }: { children: ReactNode }) {
  return <div className={styles.buttons}>{children}</div>;
}
