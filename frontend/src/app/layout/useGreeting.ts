import { useTranslation } from 'react-i18next';
import { isEvening } from '@/shared/lib/kyivTime';

/** "Добрий день, Іван!" until 17:00 in Kyiv, "Добрий вечір, Іван!" from 17:00. The name as in the profile. */
export function useGreeting(firstName: string, now: Date): string {
  const { t } = useTranslation();
  return isEvening(now) ? t('greeting.evening', { name: firstName }) : t('greeting.day', { name: firstName });
}
