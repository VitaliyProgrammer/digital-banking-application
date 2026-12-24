import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { useRequestErrorText } from '@/shared/lib/forms';
import { formatNumber, formatSignedMoney, type Currency } from '@/shared/lib/money';
import { CurrencyTiles, type CurrencyTile } from '@/shared/ui/CurrencyTiles/CurrencyTiles';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { SavingsJar } from '../api/savingsApi';
import { useOpenJar, useSavingsRates } from '../model/queries';

interface JarTilesProps {
  jars: Record<Currency, SavingsJar | undefined>;
  selected: Currency;
  onSelect: (currency: Currency) => void;
}

/** One tile per currency: a jar with its rate and this month's interest, or an offer to open one. */
export function JarTiles({ jars, selected, onSelect }: JarTilesProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const requestErrorText = useRequestErrorText();
  const openJar = useOpenJar();
  // Only a hint on the tiles that are not opened: without it they still can be.
  const rates = useSavingsRates().data;

  const ratePill = (rate: number | undefined) =>
    rate !== undefined && (
      <Pill size="large" colors={{ background: 'var(--pill-savings)', color: 'var(--pill-savings-text)' }}>
        {t('savings.rate', { rate: formatNumber(rate, language) })}
      </Pill>
    );

  const tile = (jar: SavingsJar | undefined): CurrencyTile | undefined =>
    jar && {
      balance: jar.balance,
      note: t('savings.accrued', { amount: formatSignedMoney(jar.accruedInterest, jar.currency, language) }),
      footer: ratePill(jar.annualRate),
    };

  return (
    <CurrencyTiles
      aria-label={t('savings.list')}
      names={{ UAH: t('savings.names.UAH'), USD: t('savings.names.USD'), EUR: t('savings.names.EUR') }}
      tiles={{ UAH: tile(jars.UAH), USD: tile(jars.USD), EUR: tile(jars.EUR) }}
      selected={selected}
      onSelect={onSelect}
      offer={{
        text: t('savings.notOpened'),
        notes: { UAH: ratePill(rates?.UAH), USD: ratePill(rates?.USD), EUR: ratePill(rates?.EUR) },
        action: t('savings.open'),
        pending: openJar.isPending ? openJar.variables : undefined,
        error: openJar.isError ? requestErrorText(openJar.error) : undefined,
        onOpen: (currency) => openJar.mutate(currency, { onSuccess: () => onSelect(currency) }),
      }}
    />
  );
}
