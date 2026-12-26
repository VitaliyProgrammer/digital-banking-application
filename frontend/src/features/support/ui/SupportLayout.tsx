import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button/Button';
import { ChevronIcon } from '@/shared/ui/icons';
import styles from './SupportLayout.module.css';

interface SupportLayoutProps {
  list: ReactNode;
  children: ReactNode;
  /** A phone shows one of the two at a time: the list, and the chat once it is opened. */
  opened: boolean;
  onBack: () => void;
}

/** The tickets on the left, the chosen one on the right. */
export function SupportLayout({ list, children, opened, onBack }: SupportLayoutProps) {
  const { t } = useTranslation();

  return (
    <div className={cn(styles.page, opened && styles.opened)}>
      <div className={styles.list}>{list}</div>
      <div className={styles.chosen}>
        <Button variant="ghost" className={styles.back} onClick={onBack}>
          <ChevronIcon className={styles.backIcon} />
          {t('support.list.back')}
        </Button>
        {children}
      </div>
    </div>
  );
}
