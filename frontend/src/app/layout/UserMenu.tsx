import { useMutation } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/features/auth/api/authApi';
import { useAuth, useCurrentUser } from '@/features/auth/model/AuthContext';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { useRequestErrorText } from '@/shared/lib/forms';
import { formatDayMonth, kyivDayOf } from '@/shared/lib/kyivTime';
import { useDismiss } from '@/shared/lib/useDismiss';
import { setTheme, THEMES, useTheme } from '@/shared/theme/theme';
import { LanguageSwitch } from '@/shared/ui/LanguageSwitch/LanguageSwitch';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import styles from './UserMenu.module.css';

/** The avatar of the mockup: opens who the client is, how the bank looks and speaks, the password and logging out. */
export function UserMenu() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const user = useCurrentUser();
  const theme = useTheme();
  const requestErrorText = useRequestErrorText();
  const changePassword = useMutation({ mutationFn: () => authApi.requestPasswordReset(user.email) });
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(containerRef, open, close);

  const since = kyivDayOf(new Date(user.createdAt));
  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

  return (
    <div ref={containerRef} className={styles.container}>
      <button
        type="button"
        className={styles.avatar}
        aria-label={t('account.menu')}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {initials}
      </button>

      {open && (
        <div className={styles.panel}>
          <div className={styles.identity}>
            <span className={styles.name}>
              {user.firstName} {user.lastName}
            </span>
            <span className={styles.email}>{user.email}</span>
            {user.emailConfirmed && <span className={styles.confirmed}>✓ {t('account.emailConfirmed')}</span>}
            <span className={styles.since}>
              {t(user.role === 'CLIENT' ? 'account.clientSince' : 'account.employeeSince', {
                date: `${formatDayMonth(since, currentLanguage())} ${since.year}`,
              })}
            </span>
          </div>

          <div className={styles.setting}>
            <span className={styles.label}>{t('account.theme')}</span>
            <SegmentedControl
              name="theme"
              aria-label={t('account.theme')}
              className={styles.themes}
              segments={THEMES.map((value) => ({ value, label: t(`account.themes.${value}`) }))}
              value={theme}
              onChange={setTheme}
            />
          </div>

          <div className={styles.row}>
            <span className={styles.label}>{t('common.language')}</span>
            <LanguageSwitch />
          </div>

          {/* The new password is set by the link from the email: a stranger at an open computer cannot change it. */}
          {changePassword.isSuccess ? (
            <p className={styles.sent} role="status">
              {t('account.passwordLinkSent')}
            </p>
          ) : (
            <button
              type="button"
              className={styles.action}
              disabled={changePassword.isPending}
              onClick={() => changePassword.mutate()}
            >
              {t('account.changePassword')}
            </button>
          )}
          {changePassword.isError && (
            <p className={styles.failed} role="alert">
              {requestErrorText(changePassword.error)}
            </p>
          )}

          <button type="button" className={cn(styles.action, styles.logout)} onClick={() => void logout()}>
            {t('common.logout')}
          </button>
        </div>
      )}
    </div>
  );
}
