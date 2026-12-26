import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatShortDateTime } from '@/shared/lib/kyivTime';
import { Button } from '@/shared/ui/Button/Button';
import styles from './ResolutionAnswer.module.css';

interface ResolutionAnswerProps {
  /** When the ticket closes by itself. */
  closesAt: string;
  /** Which of the two answers is on its way. */
  sending: 'yes' | 'no' | undefined;
  onYes: () => void;
  onNo: () => void;
}

/** The client's answer to "is it resolved?", right under the question. */
export function ResolutionAnswer({ closesAt, sending, onYes, onNo }: ResolutionAnswerProps) {
  const { t } = useTranslation();

  return (
    <div className={styles.answer}>
      <div className={styles.buttons}>
        <Button loading={sending === 'yes'} disabled={sending === 'no'} onClick={onYes}>
          {t('support.resolution.yes')}
        </Button>
        <Button variant="soft" loading={sending === 'no'} disabled={sending === 'yes'} onClick={onNo}>
          {t('support.resolution.no')}
        </Button>
      </div>
      <p className={styles.note}>
        {t('support.resolution.closes', { time: formatShortDateTime(new Date(closesAt), currentLanguage()) })}
      </p>
    </div>
  );
}
