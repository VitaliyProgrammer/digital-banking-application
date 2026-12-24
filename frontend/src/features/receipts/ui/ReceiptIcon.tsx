import type { ReactNode } from 'react';
import { CategoryIcon } from '@/features/payments/ui/CategoryIcon';
import { ExchangeIcon, JarIcon, PlusIcon, ReceiptPaperIcon, SendIcon } from '@/shared/ui/icons';
import type { PaymentType, Receipt } from '../api/receiptsApi';
import styles from './ReceiptIcon.module.css';

const ICONS: Record<PaymentType, ReactNode> = {
  TOP_UP: <PlusIcon />,
  TRANSFER: <SendIcon />,
  CARD_TRANSFER: <SendIcon />,
  BILL_PAYMENT: <ReceiptPaperIcon />,
  EXCHANGE: <ExchangeIcon />,
  SAVINGS_DEPOSIT: <JarIcon />,
  SAVINGS_WITHDRAWAL: <JarIcon />,
  TAX_PAYMENT: <ReceiptPaperIcon />,
};

/** One bill has the icon of its service; bills paid together and other payments have one of their own. */
export function ReceiptIcon({ receipt: { type, services } }: { receipt: Receipt }) {
  const [service, ...more] = services;
  return service && more.length === 0 ? (
    <CategoryIcon category={service} />
  ) : (
    <span className={styles.icon}>{ICONS[type]}</span>
  );
}
