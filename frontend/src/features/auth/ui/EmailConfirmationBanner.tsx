import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRequestErrorText } from '@/shared/lib/forms';
import { Button } from '@/shared/ui/Button/Button';
import { authApi } from '../api/authApi';
import { useAuth, useCurrentUser } from '../model/AuthContext';
import styles from './EmailConfirmationBanner.module.css';

/** Reminds a new client to open the link from the email: until then the bank does not send their money out. */
export function EmailConfirmationBanner() {
  const { emailConfirmed } = useCurrentUser();
  return emailConfirmed ? null : <Reminder />;
}

function Reminder() {
  const { t } = useTranslation();
  const { email } = useCurrentUser();
  const { refreshUser } = useAuth();
  const requestErrorText = useRequestErrorText();
  const resend = useMutation({ mutationFn: authApi.resendEmailConfirmation });

  // The link opens in another tab: once the client is back here, the reminder disappears by itself.
  useEffect(() => {
    const onFocus = () => void refreshUser();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshUser]);

  return (
    <section className={styles.banner} aria-label={t('auth.confirmation.title')}>
      <div className={styles.text}>
        <p className={styles.title}>{t('auth.confirmation.title')}</p>
        <p className={styles.note} role="status">
          {resend.isSuccess
            ? t('auth.confirmation.resent', { email })
            : t('auth.confirmation.note', { email })}
        </p>
        {resend.isError && (
          <p className={styles.error} role="alert">
            {requestErrorText(resend.error)}
          </p>
        )}
      </div>
      <Button
        variant="soft"
        loading={resend.isPending}
        disabled={resend.isSuccess}
        onClick={() => resend.mutate()}
      >
        {t('auth.confirmation.resend')}
      </Button>
    </section>
  );
}
