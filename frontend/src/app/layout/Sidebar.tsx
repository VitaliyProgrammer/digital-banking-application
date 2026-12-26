import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { useCurrentUser } from '@/features/auth/model/AuthContext';
import { cn } from '@/shared/lib/cn';
import { Logo } from '@/shared/ui/Logo/Logo';
import { NAVIGATION, STAFF_NAVIGATION } from './navigation';
import styles from './Sidebar.module.css';

interface SidebarProps {
  open: boolean;
  onNavigate: () => void;
}

export function Sidebar({ open, onNavigate }: SidebarProps) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const navigation = user.role === 'CLIENT' ? NAVIGATION : STAFF_NAVIGATION;

  return (
    <aside id="sidebar" className={cn(styles.sidebar, open && styles.open)}>
      <div className={styles.inner}>
        <div className={styles.logo}>
          <Logo />
        </div>

        <nav aria-label={t('nav.label')}>
          <ul className={styles.list}>
            {navigation.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) => cn(styles.link, isActive && styles.active)}
                  onClick={onNavigate}
                >
                  {t(`nav.${item.label}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </aside>
  );
}
