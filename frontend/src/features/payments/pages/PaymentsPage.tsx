import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { clientAccountsByCurrency } from '@/features/accounts/model/clientAccounts';
import { useAccounts } from '@/features/accounts/model/queries';
import { CashbackPanel } from '@/features/cashback/ui/CashbackPanel';
import { shortIban } from '@/shared/lib/iban';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { useProviders } from '../model/billPayments';
import { BillPaymentDone } from '../ui/BillPaymentDone';
import { BillPaymentForm, type BillPaymentResult } from '../ui/BillPaymentForm';
import { ProviderPicker } from '../ui/ProviderPicker';
import type { TransferSource } from '../ui/SourcePicker';
import styles from './PaymentPages.module.css';

/** Utilities, internet and mobile. Providers are paid in hryvnia, so always from the hryvnia account. */
export function PaymentsPage() {
  const { t } = useTranslation();
  const accounts = useAccounts();
  const providers = useProviders();
  const [providerId, setProviderId] = useState<string | null>(null);
  const [result, setResult] = useState<BillPaymentResult | null>(null);

  if (accounts.isError || providers.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('payments.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (!accounts.data || !providers.data) {
    return <BrandLoader area="section" />;
  }

  const account = clientAccountsByCurrency(accounts.data).UAH;
  const provider = providers.data.find((item) => item.id === providerId) ?? providers.data[0];
  const source: TransferSource | null =
    account?.status === 'ACTIVE'
      ? {
          id: account.id,
          name: t('accounts.names.UAH'),
          number: shortIban(account.number),
          currency: account.currency,
          balance: account.balance,
          spendable: account.balance + (account.creditLimit ?? 0),
        }
      : null;

  return (
    <div className={styles.page}>
      <Panel className={styles.main}>
        <PanelTitle>{t('payments.title')}</PanelTitle>

        {!source && <PanelMessage>{t('payments.noAccount')}</PanelMessage>}
        {source && !provider && <PanelMessage>{t('payments.noProviders')}</PanelMessage>}
        {source && result && (
          <BillPaymentDone result={result} source={source} onAnother={() => setResult(null)} />
        )}
        {source && provider && !result && (
          <>
            <ProviderPicker providers={providers.data} value={provider.id} onChange={setProviderId} />
            <BillPaymentForm key={provider.id} provider={provider} source={source} onDone={setResult} />
          </>
        )}
      </Panel>

      <div className={styles.column}>
        <CashbackPanel />
      </div>
    </div>
  );
}
