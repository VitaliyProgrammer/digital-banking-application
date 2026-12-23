import { currentLanguage } from '@/shared/i18n/i18n';
import { formatDayMonth, kyivToday, monthName, nextMonth } from './kyivTime';
import { useNow } from './useNow';

/** This month's name and "1 грудня": when its interest and cashback are paid. */
export function usePayoutDate(): { month: string; payout: string } {
  const language = currentLanguage();
  const today = kyivToday(useNow());
  return {
    month: monthName(today.month, language),
    payout: formatDayMonth(nextMonth(today), language),
  };
}
