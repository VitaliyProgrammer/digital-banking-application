import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ACCOUNT_CURRENCIES, clientAccountsByCurrency } from '@/features/accounts/model/clientAccounts';
import { useAccounts } from '@/features/accounts/model/queries';
import type { TransferSource } from '@/features/payments/ui/SourcePicker';
import { shortIban } from '@/shared/lib/iban';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { ExchangeDone } from '../ui/ExchangeDone';
import { ExchangeForm, type ExchangeResult } from '../ui/ExchangeForm';
import { RatesPanel } from '../ui/RatesPanel';
import styles from './ExchangePage.module.css';

/** Exchange between the client's own accounts, and the rates it goes by. */
export function ExchangePage() {
  const { t } = useTranslation();
  const accounts = useAccounts();
  const [result, setResult] = useState<ExchangeResult | null>(null);

  if (accounts.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('exchange.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (!accounts.data) {
    return <BrandLoader area="section" />;
  }

  const byCurrency = clientAccountsByCurrency(accounts.data);
  const sources = ACCOUNT_CURRENCIES.flatMap((currency): TransferSource[] => {
    const account = byCurrency[currency];
    if (account?.status !== 'ACTIVE') {
      return [];
    }
    return [
      {
        id: account.id,
        name: t(`accounts.names.${currency}`),
        number: shortIban(account.number),
        currency,
        balance: account.balance,
        spendable: account.balance,
      },
    ];
  });
  const [first] = sources;

  return (
    <div className={styles.page}>
      <Panel className={styles.main}>
        <PanelTitle>{t('exchange.title')}</PanelTitle>

        {result && <ExchangeDone result={result} onAnother={() => setResult(null)} />}
        {!result && first && sources.length > 1 && (
          <ExchangeForm accounts={sources} initialSourceId={first.id} onDone={setResult} />
        )}
        {!result && sources.length < 2 && (
          <div className={styles.empty}>
            <PanelMessage>{t('exchange.oneAccount')}</PanelMessage>
            <ButtonLink variant="soft" to="/accounts">
              {t('exchange.openAccount')}
            </ButtonLink>
          </div>
        )}
      </Panel>

      <RatesPanel />
    </div>
  );
}
