import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import { cn } from '@/shared/lib/cn';
import { BoltIcon, DropIcon, FlameIcon, HeatingIcon, PhoneIcon, WifiIcon } from '@/shared/ui/icons';
import type { Provider } from '../api/paymentsApi';
import styles from './ProviderPicker.module.css';

const LOOKS: Record<ProviderCategory, { icon: ReactNode; tone: 'utilities' | 'internet' | 'mobile' }> = {
  ELECTRICITY: { icon: <BoltIcon />, tone: 'utilities' },
  WATER: { icon: <DropIcon />, tone: 'utilities' },
  GAS: { icon: <FlameIcon />, tone: 'utilities' },
  HEATING: { icon: <HeatingIcon />, tone: 'utilities' },
  INTERNET: { icon: <WifiIcon />, tone: 'internet' },
  MOBILE: { icon: <PhoneIcon />, tone: 'mobile' },
};

interface ProviderPickerProps {
  providers: Provider[];
  value: string;
  onChange: (providerId: string) => void;
}

export function ProviderPicker({ providers, value, onChange }: ProviderPickerProps) {
  const { t } = useTranslation();

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{t('payments.provider')}</legend>
      <div className={styles.options}>
        {providers.map((provider) => {
          const { icon, tone } = LOOKS[provider.category];
          return (
            <label key={provider.id} className={cn(styles.option, provider.id === value && styles.chosen)}>
              <input
                type="radio"
                name="provider"
                className={styles.radio}
                checked={provider.id === value}
                onChange={() => onChange(provider.id)}
              />
              <span className={cn(styles.icon, styles[tone])}>{icon}</span>
              <span className={styles.text}>
                <span className={styles.category}>{t(`payments.categories.${provider.category}`)}</span>
                <span className={styles.name}>{provider.name}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
