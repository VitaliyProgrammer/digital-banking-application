import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { useRequestErrorText } from '@/shared/lib/forms';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { authApi } from '../api/authApi';
import { useAuth } from '../model/AuthContext';
import { AuthLayout } from '../ui/AuthLayout';
import styles from './AuthPages.module.css';

/** Opens from the link in the confirmation email: /app/confirm-email?token=… Works logged in or not. */
export function ConfirmEmailPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const { state, refreshUser } = useAuth();
  const requestErrorText = useRequestErrorText();

  // A query rather than an effect: it runs once per token, and confirming twice is harmless for the bank anyway.
  const confirmation = useQuery({
    queryKey: ['email-confirmation', token],
    queryFn: () => authApi.confirmEmail(token).then(() => true),
    enabled: token !== '',
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (confirmation.isSuccess) {
      void refreshUser();
    }
  }, [confirmation.isSuccess, refreshUser]);

  return (
    <AuthLayout title={t('auth.confirmation.pageTitle')}>
      {token === '' && <FormAlert tone="error">{t('auth.confirmation.noToken')}</FormAlert>}
      {confirmation.isLoading && <p className={styles.note}>{t('common.loading')}</p>}
      {confirmation.isSuccess && <FormAlert tone="success">{t('auth.confirmation.done')}</FormAlert>}
      {confirmation.isError && <FormAlert tone="error">{requestErrorText(confirmation.error)}</FormAlert>}
      <Link className={styles.link} to="/">
        {state.status === 'authenticated' ? t('auth.confirmation.toBank') : t('auth.confirmation.toLogin')}
      </Link>
    </AuthLayout>
  );
}
