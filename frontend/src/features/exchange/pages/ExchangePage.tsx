import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAccounts } from '@/features/accounts/model/queries';
import { useCards } from '@/features/cards/model/queries';
import { accountCardSources } from '@/features/payments/model/accountSources';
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
  const cards = useCards();
  const [result, setResult] = useState<ExchangeResult | null>(null);

  if (accounts.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('exchange.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (!accounts.data || cards.isPending) {
    return <BrandLoader area="section" />;
  }

  const sources = accountCardSources(accounts.data, cards.data ?? [], t);
  const [first] = sources;
  const canExchange = new Set(sources.map(({ currency }) => currency)).size > 1;

  return (
    <div className={styles.page}>
      <Panel className={styles.main}>
        <PanelTitle>{t('exchange.title')}</PanelTitle>

        {result && <ExchangeDone result={result} onAnother={() => setResult(null)} />}
        {!result && first && canExchange && (
          <ExchangeForm accounts={sources} initialSourceId={first.id} onDone={setResult} />
        )}
        {!result && !canExchange && (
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
