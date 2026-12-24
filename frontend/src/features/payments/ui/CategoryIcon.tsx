import type { ReactNode } from 'react';
import type { ProviderCategory } from '@/features/cashback/api/cashbackApi';
import { cn } from '@/shared/lib/cn';
import {
  BoltIcon,
  DropIcon,
  FlameIcon,
  HeatingIcon,
  HomeServiceIcon,
  MeterIcon,
  PhoneIcon,
  TvIcon,
  WasteIcon,
  WifiIcon,
} from '@/shared/ui/icons';
import styles from './CategoryIcon.module.css';

const ICONS: Record<ProviderCategory, ReactNode> = {
  ELECTRICITY: <BoltIcon />,
  WATER: <DropIcon />,
  GAS: <FlameIcon />,
  HEATING: <HeatingIcon />,
  INTERNET: <WifiIcon />,
  TV: <TvIcon />,
  WASTE: <WasteIcon />,
  METERS: <MeterIcon />,
  OTHER: <HomeServiceIcon />,
  MOBILE: <PhoneIcon />,
};

interface CategoryIconProps {
  category: ProviderCategory;
  size?: 'medium' | 'large';
}

export function CategoryIcon({ category, size = 'medium' }: CategoryIconProps) {
  return (
    <span className={cn(styles.icon, styles[category], size === 'large' && styles.large)}>
      {ICONS[category]}
    </span>
  );
}
