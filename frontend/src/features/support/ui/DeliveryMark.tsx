import { useTranslation } from 'react-i18next';
import { CheckIcon, EyeIcon } from '@/shared/ui/icons';
import styles from './DeliveryMark.module.css';

/** A check: the bank has the message. An eye next to it: the other side has seen it. */
export function DeliveryMark({ read }: { read: boolean }) {
  const { t } = useTranslation();
  const label = read ? t('support.conversation.read') : t('support.conversation.sent');

  return (
    <span role="img" aria-label={label} title={label} className={styles.mark}>
      <CheckIcon />
      {read && <EyeIcon />}
    </span>
  );
}
