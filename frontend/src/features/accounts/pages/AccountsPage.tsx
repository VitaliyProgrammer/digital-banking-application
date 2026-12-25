import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useCards } from '@/features/cards/model/queries';
import { TopUpForm } from '@/features/payments/ui/TopUpForm';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage } from '@/shared/ui/Panel/Panel';
import { StatementLayout } from '@/shared/ui/StatementLayout/StatementLayout';
import { everydayAccounts } from '../model/clientAccounts';
import { useAccounts } from '../model/queries';
import { AccountDetails } from '../ui/AccountDetails';
import { AccountTiles } from '../ui/AccountTiles';
import { Statement } from '../ui/Statement';
import styles from './AccountsPage.module.css';

const ACCOUNT_PARAM = 'account';
const CURRENCY_PARAM = 'currency';

/**
 * The client's accounts, one with every card. The chosen one is in the address (/accounts?account=…), so a reload or
 * a link from another page opens the same account; /accounts?currency=USD opens the first one in dollars.
 */
export function AccountsPage() {
  const { t } = useTranslation();
  const accounts = useAccounts();
  // Only the names of the accounts need the cards, so the page works without them too.
  const cards = useCards();
  const [searchParams, setSearchParams] = useSearchParams();

  if (accounts.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('accounts.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (!accounts.data || cards.isPending) {
    return <BrandLoader area="section" />;
  }

  const list = everydayAccounts(accounts.data, cards.data ?? []);
  const account =
    list.find(({ id }) => id === searchParams.get(ACCOUNT_PARAM)) ??
    list.find(({ currency }) => currency === searchParams.get(CURRENCY_PARAM)) ??
    list[0];

  const tiles = (
    <AccountTiles
      accounts={list}
      cards={cards.data ?? []}
      selected={account?.id}
      onSelect={(accountId) => setSearchParams({ [ACCOUNT_PARAM]: accountId }, { replace: true })}
    />
  );

  if (!account) {
    return tiles;
  }

  return (
    <StatementLayout tiles={tiles} statement={<Statement key={account.id} account={account} />}>
      <TopUpForm key={account.id} account={account} />
      <AccountDetails account={account} />
    </StatementLayout>
  );
}
