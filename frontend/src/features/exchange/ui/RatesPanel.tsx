import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatDayMonth, parseIsoDate } from '@/shared/lib/kyivTime';
import { formatAmount } from '@/shared/lib/money';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { useExchangeRates } from '../model/queries';
import styles from './RatesPanel.module.css';

/** The bank's rates beside the official ones of the National Bank, with the day the official ones are for. */
export function RatesPanel() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const rates = useExchangeRates();
  const [first] = rates.data ?? [];

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('home.rates.title')}</PanelTitle>
      {rates.isError ? (
        <PanelMessage>{t('home.loadFailed')}</PanelMessage>
      ) : (
        <>
          <table className={styles.rates}>
            <thead>
              <tr>
                <th scope="col">{t('home.rates.currency')}</th>
                <th scope="col">{t('home.rates.buy')}</th>
                <th scope="col">{t('home.rates.sell')}</th>
                <th scope="col">{t('exchange.rates.official')}</th>
              </tr>
            </thead>
            <tbody>
              {rates.data?.map((rate) => (
                <tr key={rate.currency}>
                  <th scope="row">{rate.currency}</th>
                  <td>{formatAmount(rate.buy, language)}</td>
                  <td>{formatAmount(rate.sell, language)}</td>
                  <td>{formatAmount(rate.officialRate, language)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {first && (
            <p className={styles.note}>
              {t(first.stale ? 'exchange.rates.stale' : 'exchange.rates.date', {
                date: formatDayMonth(parseIsoDate(first.officialRateDate), language),
              })}
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
