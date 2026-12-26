import type { Language } from '@/shared/i18n/i18n';
import { monthName } from '@/shared/lib/kyivTime';

const ROMAN = ['I', 'II', 'III', 'IV'];

/** "2026-Q4" → "IV квартал 2026" / "Q4 2026"; "2026-11" → "Листопад 2026" / "November 2026". */
export function taxPeriodName(period: string, language: Language): string {
  const [year = '', part = ''] = period.split('-');
  if (part.startsWith('Q')) {
    return language === 'uk'
      ? `${ROMAN[Number(part.slice(1)) - 1] ?? part} квартал ${year}`
      : `${part} ${year}`;
  }
  const month = monthName(Number(part), language);
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${year}`;
}
