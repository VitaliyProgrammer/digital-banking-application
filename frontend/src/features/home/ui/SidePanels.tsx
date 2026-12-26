import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { everydayAccounts } from '@/features/accounts/model/clientAccounts';
import { useAccounts } from '@/features/accounts/model/queries';
import { useExchangeRates } from '@/features/exchange/model/queries';
import { useSavingsJars } from '@/features/savings/model/queries';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatAmount, formatNumber, formatSignedMoney, sumMoney } from '@/shared/lib/money';
import { usePayoutDate } from '@/shared/lib/usePayoutDate';
import { AnimatedMoney } from '@/shared/ui/AnimatedMoney/AnimatedMoney';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { Pill } from '@/shared/ui/Pill/Pill';
import styles from './SidePanels.module.css';

const FOREIGN_CURRENCIES = ['USD', 'EUR'] as const;

export function CurrencyAccountsPanel() {
  const { t } = useTranslation();
  const accounts = useAccounts();

  return (
    <Panel className={styles.panel}>
      <PanelTitle className={styles.titleSpaced}>{t('home.currency.title')}</PanelTitle>
      {accounts.isError ? (
        <PanelMessage>{t('home.loadFailed')}</PanelMessage>
      ) : (
        <div className={styles.currencies}>
          {FOREIGN_CURRENCIES.map((currency) => {
            // Only their sum is shown, so the cards that set the order are not needed.
            const opened = everydayAccounts(accounts.data ?? [], []).filter(
              (item) => item.currency === currency,
            );
            const total = sumMoney(opened.map(({ balance }) => balance));
            return (
              <Link key={currency} className={styles.currency} to={`/accounts?currency=${currency}`}>
                <span className={styles.currencyName}>{t(`home.currency.names.${currency}`)}</span>
                <span className={opened.length > 0 ? styles.currencyAmount : styles.currencyOpen}>
                  {opened.length > 0 ? (
                    <AnimatedMoney name={`total-${currency}`} amount={total} currency={currency} />
                  ) : (
                    t('home.currency.open')
                  )}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

export function SavingsPanel() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const jars = useSavingsJars();
  const { month, payout } = usePayoutDate();
  const jar = jars.data?.find((item) => item.currency === 'UAH');

  if (jars.isError) {
    return (
      <Panel className={styles.panel}>
        <PanelMessage>{t('home.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  return (
    <Panel className={styles.panel}>
      <div className={styles.titleRow}>
        <PanelTitle>{t('home.savings.title')}</PanelTitle>
        {jar && (
          <Pill
            size="large"
            colors={{ background: 'var(--pill-savings)', color: 'var(--pill-savings-text)' }}
          >
            {t('home.savings.rate', { rate: formatNumber(jar.annualRate, language) })}
          </Pill>
        )}
      </div>

      {jar ? (
        <>
          <p className={styles.bigAmount}>
            <AnimatedMoney name={jar.id} amount={jar.balance} currency="UAH" />
          </p>
          <div className={styles.accruedRow}>
            <span>{t('home.savings.accrued', { month })}</span>
            <strong className={styles.accrued}>
              {formatSignedMoney(jar.accruedInterest, 'UAH', language)}
            </strong>
          </div>
          <p className={styles.note}>{t('home.savings.note', { date: payout })}</p>
        </>
      ) : (
        jars.data && (
          <div className={styles.empty}>
            <PanelMessage>{t('home.savings.empty')}</PanelMessage>
            <ButtonLink variant="soft" to="/savings">
              {t('home.savings.open')}
            </ButtonLink>
          </div>
        )
      )}
    </Panel>
  );
}

export function BankRatesPanel() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const rates = useExchangeRates();

  return (
    <Panel className={styles.panel}>
      <PanelTitle className={styles.titleSpaced}>{t('home.rates.title')}</PanelTitle>
      {rates.isError ? (
        <PanelMessage>{t('home.loadFailed')}</PanelMessage>
      ) : (
        <div className={styles.rates}>
          <span className={styles.ratesHead}>{t('home.rates.currency')}</span>
          <span className={styles.ratesHead}>{t('home.rates.buy')}</span>
          <span className={styles.ratesHead}>{t('home.rates.sell')}</span>
          {rates.data?.map((rate) => (
            <div key={rate.currency} className={styles.ratesRow}>
              <strong>{rate.currency}</strong>
              <span>{formatAmount(rate.buy, language)}</span>
              <span>{formatAmount(rate.sell, language)}</span>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
