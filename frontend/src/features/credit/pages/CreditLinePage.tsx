import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAccounts } from '@/features/accounts/model/queries';
import { useCards } from '@/features/cards/model/queries';
import { TopUpForm } from '@/features/payments/ui/TopUpForm';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatMoney } from '@/shared/lib/money';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { Panel, PanelMessage } from '@/shared/ui/Panel/Panel';
import { useApplyForCredit, useCreditApplications, useCreditLine } from '../model/queries';
import { repayments } from '../model/repayment';
import { ApplicationForm } from '../ui/ApplicationForm';
import { ApplicationResult } from '../ui/ApplicationResult';
import { CreditSummary } from '../ui/CreditSummary';
import { CreditTermsPanel } from '../ui/CreditTermsPanel';
import { GracePeriodPanel } from '../ui/GracePeriodPanel';
import { StatementList } from '../ui/StatementList';
import styles from './CreditLinePage.module.css';

/** With a limit: what is owed and by when. Without one: the application and the bank's answer. */
export function CreditLinePage() {
  const { t } = useTranslation();
  const language = currentLanguage();
  const creditLine = useCreditLine();
  const accounts = useAccounts();
  const cards = useCards();
  const applications = useCreditApplications();
  // Lives here and not in the form: an approval replaces the form with the line, and the good news must stay.
  const apply = useApplyForCredit();
  // Once shown, the repayment form stays: it holds the confirmation, and the debt is gone by the time it appears.
  const [owed, setOwed] = useState(false);
  if (!owed && creditLine.data && creditLine.data.debt > 0) {
    setOwed(true);
  }

  if (creditLine.isError || accounts.isError || cards.isError || applications.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('credit.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (creditLine.data === undefined || !accounts.data || !cards.data || !applications.data) {
    return <BrandLoader area="section" />;
  }

  const line = creditLine.data;

  if (!line) {
    const latest = applications.data[0];
    const hryvniaAccounts = new Set(
      accounts.data.filter(({ currency }) => currency === 'UAH').map(({ id }) => id),
    );
    const hasUniversalCard = cards.data.some(
      (card) => card.type === 'UNIVERSAL' && card.status !== 'CLOSED' && hryvniaAccounts.has(card.accountId),
    );

    return (
      <div className={styles.page}>
        <div className={styles.column}>
          {latest && <ApplicationResult key={latest.id} application={latest} />}
          {latest?.status !== 'MANUAL_REVIEW' && (
            <ApplicationForm apply={apply} hasUniversalCard={hasUniversalCard} />
          )}
        </div>
        <CreditTermsPanel />
      </div>
    );
  }

  const account = accounts.data.find(({ id }) => id === line.accountId);
  const approved = apply.data?.status === 'APPROVED' ? apply.data.approvedLimit : null;

  return (
    <div className={styles.page}>
      <div className={styles.column}>
        {approved !== null && (
          <div className={styles.approved}>
            <FormAlert tone="success">
              {t('credit.approved', { amount: formatMoney(approved, 'UAH', language) })}
            </FormAlert>
          </div>
        )}
        <CreditSummary line={line} />
        <GracePeriodPanel line={line} />
        <div className={styles.statements}>
          <StatementList />
        </div>
      </div>
      <div className={styles.column}>
        {account && owed && (
          <TopUpForm
            account={account}
            title={t('credit.repay.title')}
            subtitle={t('credit.repay.subtitle')}
            suggestions={repayments(line).map(({ kind, amount }) => ({
              label: t(`credit.repay.${kind}`),
              amount,
            }))}
          />
        )}
        <div className={styles.terms}>
          <CreditTermsPanel />
        </div>
      </div>
    </div>
  );
}
