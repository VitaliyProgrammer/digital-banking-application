import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { everydayAccounts } from '@/features/accounts/model/clientAccounts';
import { useAccounts } from '@/features/accounts/model/queries';
import { useCards } from '@/features/cards/model/queries';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import { accountSources } from '../model/accountSources';
import { cardSources } from '../model/cardSources';
import type { TransferKind } from '../model/transfers';
import { OwnRequisites } from '../ui/OwnRequisites';
import type { TransferSource } from '../ui/SourcePicker';
import { TransferDone } from '../ui/TransferDone';
import { TransferForm, type TransferResult } from '../ui/TransferForm';
import styles from './PaymentPages.module.css';

const KIND_PARAM = 'to';
const CARD_PARAM = 'card';

/**
 * Money to another client or to the client's own card: to a card, unless the address says /transfers?to=iban.
 * The source may be in the address too (&card=…), so a card's page can open a transfer from that very card.
 */
export function TransfersPage() {
  const { t } = useTranslation();
  const accounts = useAccounts();
  const cards = useCards();
  const [searchParams, setSearchParams] = useSearchParams();
  const [result, setResult] = useState<TransferResult | null>(null);

  if (accounts.isError || cards.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('transfers.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (!accounts.data || !cards.data) {
    return <BrandLoader area="section" />;
  }

  const kind: TransferKind = searchParams.get(KIND_PARAM) === 'iban' ? 'iban' : 'card';
  const sources =
    kind === 'iban'
      ? accountSources(accounts.data, cards.data, t)
      : cardSources(cards.data, accounts.data, t);
  const wanted = sources.find((source) => source.id === searchParams.get(CARD_PARAM));

  return (
    <div className={styles.page}>
      <Panel className={styles.main}>
        <div className={styles.head}>
          <PanelTitle>{t('transfers.title')}</PanelTitle>
          {!result && (
            <SegmentedControl
              name="kind"
              aria-label={t('transfers.kind')}
              className={styles.kinds}
              segments={[
                { value: 'iban', label: t('transfers.kinds.iban') },
                { value: 'card', label: t('transfers.kinds.card') },
              ]}
              value={kind}
              onChange={(next) => setSearchParams({ [KIND_PARAM]: next }, { replace: true })}
            />
          )}
        </div>

        {result && <TransferDone result={result} onAnother={() => setResult(null)} />}
        {!result && sources.length === 0 && <PanelMessage>{t(`transfers.noSources.${kind}`)}</PanelMessage>}
        {!result && sources.length > 0 && (
          <TransferForm
            key={kind}
            kind={kind}
            sources={sources}
            initialSourceId={(wanted ?? (sources[0] as TransferSource)).id}
            onDone={setResult}
          />
        )}
      </Panel>

      <div className={styles.column}>
        <OwnRequisites accounts={everydayAccounts(accounts.data, cards.data)} cards={cards.data} />
      </div>
    </div>
  );
}
