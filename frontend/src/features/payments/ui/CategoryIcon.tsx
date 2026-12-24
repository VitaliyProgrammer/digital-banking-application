import type { ReactNode } from 'react';
import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import { cn } from '@/shared/lib/cn';
import { BoltIcon, DropIcon, FlameIcon, HeatingIcon, PhoneIcon, WifiIcon } from '@/shared/ui/icons';
import styles from './CategoryIcon.module.css';

const LOOKS: Record<ProviderCategory, { icon: ReactNode; tone: 'utilities' | 'internet' | 'mobile' }> = {
  ELECTRICITY: { icon: <BoltIcon />, tone: 'utilities' },
  WATER: { icon: <DropIcon />, tone: 'utilities' },
  GAS: { icon: <FlameIcon />, tone: 'utilities' },
  HEATING: { icon: <HeatingIcon />, tone: 'utilities' },
  INTERNET: { icon: <WifiIcon />, tone: 'internet' },
  MOBILE: { icon: <PhoneIcon />, tone: 'mobile' },
};

export function CategoryIcon({ category }: { category: ProviderCategory }) {
  const { icon, tone } = LOOKS[category];
  return <span className={cn(styles.icon, styles[tone])}>{icon}</span>;
}
