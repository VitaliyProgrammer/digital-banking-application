import type { Language } from '@/shared/i18n/i18n';
import { formatRate } from '@/shared/lib/money';
import type { ExchangeQuote } from '../api/exchangeApi';

/**
 * "1 USD = 41,35 UAH", whichever way the money goes: people know the price of a dollar in hryvnias,
 * nobody knows the price of a hryvnia in dollars.
 */
export function rateText(
  { fromCurrency, toCurrency, rate }: Pick<ExchangeQuote, 'fromCurrency' | 'toCurrency' | 'rate'>,
  language: Language,
): string {
  const [one, other, price] =
    fromCurrency === 'UAH' ? [toCurrency, fromCurrency, 1 / rate] : [fromCurrency, toCurrency, rate];
  return `1\u00A0${one} = ${formatRate(price, language)}\u00A0${other}`;
}
