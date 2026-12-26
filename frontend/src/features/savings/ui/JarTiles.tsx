import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { ACCOUNT_CURRENCIES } from '@/features/accounts/model/clientAccounts';
import { currentLanguage } from '@/shared/i18n/i18n';
import { cn } from '@/shared/lib/cn';
import { useRequestErrorText } from '@/shared/lib/forms';
import { formatNumber, formatSignedMoney, type Currency } from '@/shared/lib/money';
import { AnimatedMoney } from '@/shared/ui/AnimatedMoney/AnimatedMoney';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { SavingsJar } from '../api/savingsApi';
import { useOpenJar, useSavingsRates } from '../model/queries';
import { JarPicture } from './JarPicture';
import styles from './JarTiles.module.css';

interface JarTilesProps {
  jars: Record<Currency, SavingsJar | undefined>;
  selected: Currency;
  /** The tile of the chosen jar, to bring it into view. */
  chosenRef: Ref<HTMLLIElement>;
  onSelect: (currency: Currency) => void;
}

/** One jar per currency: a filled one to choose, with its rate and this month's interest, or an empty one to open. */
export function JarTiles({ jars, selected, chosenRef, onSelect }: JarTilesProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const requestErrorText = useRequestErrorText();
  const openJar = useOpenJar();
  // Only a hint on the jars that are not opened: without it they still can be.
  const rates = useSavingsRates().data;

  const ratePill = (rate: number | undefined) =>
    rate !== undefined && (
      <Pill
        size="large"
        className={styles.rate}
        colors={{ background: 'var(--pill-savings)', color: 'var(--pill-savings-text)' }}
      >
        {t('savings.rate', { rate: formatNumber(rate, language) })}
      </Pill>
    );

  return (
    <div className={styles.wrapper}>
      {openJar.isError && <FormAlert tone="error">{requestErrorText(openJar.error)}</FormAlert>}

      <ul className={styles.tiles} aria-label={t('savings.list')}>
        {ACCOUNT_CURRENCIES.map((currency) => {
          const jar = jars[currency];
          const picture = (
            <span className={styles.picture}>
              <JarPicture jarId={jar?.id} currency={currency} balance={jar?.balance ?? 0} />
            </span>
          );
          const name = <span className={styles.name}>{t(`savings.names.${currency}`)}</span>;

          if (!jar) {
            return (
              <li key={currency} className={cn(styles.tile, styles.notOpened)}>
                {picture}
                <span className={styles.text}>
                  {name}
                  <span className={styles.note}>{t('savings.notOpened')}</span>
                  {ratePill(rates?.[currency])}
                  <Button
                    variant="soft"
                    className={styles.open}
                    loading={openJar.isPending && openJar.variables === currency}
                    disabled={openJar.isPending}
                    onClick={() => openJar.mutate(currency, { onSuccess: () => onSelect(currency) })}
                  >
                    {t('savings.open')}
                  </Button>
                </span>
              </li>
            );
          }

          const chosen = currency === selected;
          return (
            <li key={currency} ref={chosen ? chosenRef : undefined} className={styles.item}>
              <button
                type="button"
                className={cn(styles.tile, styles.choice, chosen && styles.chosen)}
                aria-pressed={chosen}
                onClick={() => onSelect(currency)}
              >
                {picture}
                <span className={styles.text}>
                  {name}
                  <span className={styles.balance}>
                    <AnimatedMoney name={jar.id} amount={jar.balance} currency={currency} />
                  </span>
                  <span className={styles.note}>
                    {t('savings.accrued', {
                      amount: formatSignedMoney(jar.accruedInterest, currency, language),
                    })}
                  </span>
                  {ratePill(jar.annualRate)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
