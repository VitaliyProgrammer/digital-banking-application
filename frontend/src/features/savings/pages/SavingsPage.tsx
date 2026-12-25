import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ACCOUNT_CURRENCIES, isCurrency } from '@/features/accounts/model/clientAccounts';
import { useAccounts } from '@/features/accounts/model/queries';
import { Statement } from '@/features/accounts/ui/Statement';
import { useCards } from '@/features/cards/model/queries';
import { accountSources } from '@/features/payments/model/accountSources';
import type { Currency } from '@/shared/lib/money';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage } from '@/shared/ui/Panel/Panel';
import { useSavingsJars } from '../model/queries';
import { JarInterest } from '../ui/JarInterest';
import { JarTiles } from '../ui/JarTiles';
import { JarTransferForm } from '../ui/JarTransferForm';
import styles from './SavingsPage.module.css';

const CURRENCY_PARAM = 'currency';

/** The client's savings jars, one per currency. The chosen one is in the address: /savings?currency=USD. */
export function SavingsPage() {
  const { t } = useTranslation();
  const jars = useSavingsJars();
  const accounts = useAccounts();
  const cards = useCards();
  const [searchParams, setSearchParams] = useSearchParams();
  const chosenTile = useRef<HTMLLIElement>(null);

  if (jars.isError || accounts.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('savings.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (!jars.data || !accounts.data || cards.isPending) {
    return <BrandLoader area="section" />;
  }

  const jarIn = (currency: Currency) => jars.data.find((jar) => jar.currency === currency);
  const byCurrency = { UAH: jarIn('UAH'), USD: jarIn('USD'), EUR: jarIn('EUR') };
  const asked = searchParams.get(CURRENCY_PARAM);
  const selected: Currency =
    isCurrency(asked) && byCurrency[asked]
      ? asked
      : (ACCOUNT_CURRENCIES.find((currency) => byCurrency[currency]) ?? 'UAH');
  const jar = byCurrency[selected];

  const tiles = (
    <JarTiles
      jars={byCurrency}
      selected={selected}
      chosenRef={chosenTile}
      onSelect={(currency) => setSearchParams({ [CURRENCY_PARAM]: currency }, { replace: true })}
    />
  );

  if (!jar) {
    return (
      <div className={styles.empty}>
        {tiles}
        <Panel className={styles.message}>
          <PanelMessage>{t('savings.empty')}</PanelMessage>
        </Panel>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {tiles}
      <div className={styles.actions}>
        <JarTransferForm
          key={jar.id}
          jar={jar}
          accounts={accountSources(accounts.data, cards.data ?? [], t).filter(
            ({ currency }) => currency === selected,
          )}
          // On a phone the jar is above the screen by now, and the client would miss the money flying into it.
          onDone={() => chosenTile.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })}
        />
        <JarInterest jar={jar} />
      </div>
      <Statement key={jar.id} account={jar} emptyText={t('savings.statementEmpty')} />
    </div>
  );
}
