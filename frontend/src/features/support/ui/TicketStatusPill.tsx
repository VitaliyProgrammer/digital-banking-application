import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { TicketStatus } from '../api/supportApi';

const COLORS: Record<TicketStatus, ComponentProps<typeof Pill>['colors']> = {
  OPEN: { background: 'var(--pill-utilities)', color: 'var(--pill-utilities-text)' },
  IN_PROGRESS: { background: 'var(--pill-mobile)', color: 'var(--pill-mobile-text)' },
  RESOLVED: { background: 'var(--pill-savings)', color: 'var(--pill-savings-text)' },
};

export function TicketStatusPill({ status }: { status: TicketStatus }) {
  const { t } = useTranslation();
  return <Pill colors={COLORS[status]}>{t(`support.statuses.${status}`)}</Pill>;
}
