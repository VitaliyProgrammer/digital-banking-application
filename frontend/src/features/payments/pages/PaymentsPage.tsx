import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useAccounts } from '@/features/accounts/model/queries';
import { useCurrentUser } from '@/features/auth/model/AuthContext';
import { primaryCard, useCards } from '@/features/cards/model/queries';
import { CashbackPanel } from '@/features/cashback/ui/CashbackPanel';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import { useLastPaidHome, useProviders } from '../model/billPayments';
import { cardSources } from '../model/cardSources';
import { emptyBills, nextBills } from '../model/billsDraft';
import type { BillsFormInput } from '../model/billsSchema';
import { SourcePicker } from '../ui/SourcePicker';
import { BillsDone } from '../ui/BillsDone';
import { BillsForm, type BillsResult } from '../ui/BillsForm';
import { MobileDone } from '../ui/MobileDone';
import { MobileForm, type MobileResult } from '../ui/MobileForm';
import styles from './PaymentPages.module.css';

const KIND_PARAM = 'kind';
const CARD_PARAM = 'card';

/**
 * The bills of a home in one form, and mobile top-ups next to them (/payments?kind=mobile).
 * A company takes one currency, so a card is offered only when there is a company it can pay.
 */
export function PaymentsPage() {
  const { t } = useTranslation();
  const accounts = useAccounts();
  const cards = useCards();
  const providers = useProviders();
  const lastHome = useLastPaidHome();
  const user = useCurrentUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState<BillsFormInput | null>(null);
  const [billsResult, setBillsResult] = useState<BillsResult | null>(null);
  const [mobileResult, setMobileResult] = useState<MobileResult | null>(null);

  if (accounts.isError || cards.isError || providers.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('payments.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (!accounts.data || !cards.data || !providers.data || lastHome.isPending) {
    return <BrandLoader area="section" />;
  }

  const kind = searchParams.get(KIND_PARAM) === 'mobile' ? 'mobile' : 'bills';
  const payable = providers.data.filter(({ category }) => (category === 'MOBILE') === (kind === 'mobile'));
  const sources = cardSources(cards.data, accounts.data, t).filter((card) =>
    payable.some(({ currency }) => currency === card.currency),
  );
  const cardOf = (cardId: string | null | undefined) => sources.find(({ id }) => id === cardId);
  const source = cardOf(searchParams.get(CARD_PARAM)) ?? cardOf(primaryCard(cards.data)?.id) ?? sources[0];
  const companies = payable.filter(({ currency }) => currency === source?.currency);
  const result = kind === 'bills' ? billsResult : mobileResult;

  const setParam = (name: string, value: string) =>
    setSearchParams(
      (previous) => {
        previous.set(name, value);
        return previous;
      },
      { replace: true },
    );

  return (
    <div className={styles.page}>
      <Panel className={styles.main}>
        <div className={styles.head}>
          <PanelTitle>{t('payments.title')}</PanelTitle>
          <SegmentedControl
            className={styles.kinds}
            name="payment-kind"
            aria-label={t('payments.kind')}
            segments={[
              { value: 'bills', label: t('payments.kinds.bills') },
              { value: 'mobile', label: t('payments.kinds.mobile') },
            ]}
            value={kind}
            onChange={(value) => setParam(KIND_PARAM, value)}
          />
        </div>

        {payable.length === 0 && <PanelMessage>{t('payments.noProviders')}</PanelMessage>}
        {payable.length > 0 && !source && <PanelMessage>{t(`payments.noCard.${kind}`)}</PanelMessage>}
        {source && !result && (
          <SourcePicker
            legend={t('payments.card')}
            sources={sources}
            value={source.id}
            onChange={(cardId) => setParam(CARD_PARAM, cardId)}
          />
        )}
        {source && kind === 'bills' && !billsResult && (
          <BillsForm
            providers={providers.data}
            source={source}
            initial={draft ?? emptyBills(user, lastHome.data)}
            onDone={setBillsResult}
          />
        )}
        {source && kind === 'bills' && billsResult && (
          <BillsDone
            result={billsResult}
            providers={providers.data}
            source={source}
            onAnother={(refused) => {
              setDraft(nextBills(billsResult.typed, refused));
              setBillsResult(null);
            }}
          />
        )}
        {source && kind === 'mobile' && !mobileResult && (
          <MobileForm operators={companies} source={source} onDone={setMobileResult} />
        )}
        {source && kind === 'mobile' && mobileResult && (
          <MobileDone result={mobileResult} source={source} onAnother={() => setMobileResult(null)} />
        )}
      </Panel>

      <div className={styles.column}>
        <CashbackPanel />
      </div>
    </div>
  );
}
