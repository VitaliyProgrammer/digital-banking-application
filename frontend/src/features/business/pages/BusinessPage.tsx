import { useTranslation } from 'react-i18next';
import { useAccounts } from '@/features/accounts/model/queries';
import { cardOfAccount } from '@/features/accounts/model/clientAccounts';
import { Statement } from '@/features/accounts/ui/Statement';
import { useCards } from '@/features/cards/model/queries';
import { TopUpForm } from '@/features/payments/ui/TopUpForm';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage } from '@/shared/ui/Panel/Panel';
import { useBusiness } from '../model/queries';
import { BusinessSummary } from '../ui/BusinessSummary';
import { Incomes } from '../ui/Incomes';
import { OpenBusinessForm } from '../ui/OpenBusinessForm';
import { TaxJar } from '../ui/TaxJar';
import { TaxPeriods } from '../ui/TaxPeriods';
import styles from './BusinessPage.module.css';

/** The sole proprietor's (ФОП) own corner: the form to open an account, or the account, its card and the taxes. */
export function BusinessPage() {
  const { t } = useTranslation();
  const business = useBusiness();
  const accounts = useAccounts();
  const cards = useCards();

  if (business.isError || accounts.isError || cards.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('business.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (business.data === undefined || !accounts.data || !cards.data) {
    return <BrandLoader area="section" />;
  }

  if (!business.data) {
    return <OpenBusinessForm />;
  }

  const { businessAccountId } = business.data;
  const account = accounts.data.find(({ id }) => id === businessAccountId);
  // A closed card stays in sight, without its colour.
  const card =
    cardOfAccount(cards.data, businessAccountId) ??
    cards.data.find(({ accountId }) => accountId === businessAccountId);

  return (
    <div className={styles.page}>
      <div className={styles.column}>
        <BusinessSummary business={business.data} card={card} />
        <TaxPeriods business={business.data} />
        <div className={styles.history}>
          <Incomes />
          <Statement account={{ id: businessAccountId, currency: 'UAH' }} />
        </div>
      </div>
      <div className={styles.column}>
        <TaxJar business={business.data} />
        {account && (
          <TopUpForm
            account={account}
            title={t('business.topUp.title')}
            subtitle={t('business.topUp.subtitle')}
          />
        )}
      </div>
    </div>
  );
}
