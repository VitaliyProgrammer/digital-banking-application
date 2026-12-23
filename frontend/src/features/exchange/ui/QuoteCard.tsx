import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/money';
import { useSecondsLeft } from '@/shared/lib/useSecondsLeft';
import { Button } from '@/shared/ui/Button/Button';
import type { ExchangeQuote } from '../api/exchangeApi';
import { rateText } from '../model/rateText';
import styles from './QuoteCard.module.css';

interface QuoteCardProps {
  quote: ExchangeQuote;
  /** Until when the price holds, by this computer's clock. */
  deadline: number;
  accepting: boolean;
  refreshing: boolean;
  onAccept: () => void;
  onRefresh: () => void;
}

/** The bank's price with the time it holds. Once the time is up, the only way on is a new price. */
export function QuoteCard({ quote, deadline, accepting, refreshing, onAccept, onRefresh }: QuoteCardProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const seconds = useSecondsLeft(deadline);
  // An exchange already sent is finished by the bank, whatever the timer says.
  const expired = seconds === 0 && !accepting;

  return (
    <div className={styles.quote}>
      <dl className={cn(styles.facts, expired && styles.expired)}>
        <div className={styles.row}>
          <dt>{t('exchange.quote.sell')}</dt>
          <dd>{formatMoney(quote.sellAmount, quote.fromCurrency, language)}</dd>
        </div>
        <div className={cn(styles.row, styles.buy)}>
          <dt>{t('exchange.quote.buy')}</dt>
          <dd>{formatMoney(quote.buyAmount, quote.toCurrency, language)}</dd>
        </div>
        <div className={styles.row}>
          <dt>{t('exchange.quote.rate')}</dt>
          <dd>{rateText(quote, language)}</dd>
        </div>
      </dl>

      <p className={cn(styles.timer, seconds <= 5 && styles.hurry)} role="timer">
        {expired ? t('exchange.quote.expired') : t('exchange.quote.holds', { seconds })}
      </p>

      {expired ? (
        <Button type="button" fullWidth loading={refreshing} onClick={onRefresh}>
          {t('exchange.quote.refresh')}
        </Button>
      ) : (
        <Button type="button" fullWidth loading={accepting} onClick={onAccept}>
          {t('exchange.quote.accept')}
        </Button>
      )}
    </div>
  );
}
