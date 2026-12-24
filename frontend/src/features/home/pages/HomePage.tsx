import { CashbackPanel } from '@/features/cashback/ui/CashbackPanel';
import { SpendingPanel } from '@/features/spending/ui/SpendingPanel';
import { useSearchParams } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { CARD_PARAM, useMainAccount } from '../model/useMainAccount';
import { MainCardPanel } from '../ui/MainCardPanel';
import { RecentOperations } from '../ui/RecentOperations';
import { BankRatesPanel, CurrencyAccountsPanel, SavingsPanel } from '../ui/SidePanels';
import styles from './HomePage.module.css';

const SPENDING_PARAM = 'spending';

/** The home screen of the approved mockup: the card and the spending on top, operations and the rest below. */
export function HomePage() {
  const main = useMainAccount();
  const loading = main.status === 'loading';
  const [searchParams, setSearchParams] = useSearchParams();
  const card = main.status === 'ready' ? main.card : undefined;

  // Choosing a card shows its own spending; "all spending" stays one click away.
  const cardOnly = searchParams.has(CARD_PARAM) && searchParams.get(SPENDING_PARAM) !== 'all';
  const showCard = (cardId: string) => setSearchParams({ [CARD_PARAM]: cardId }, { replace: true });
  const showAll = () =>
    setSearchParams((current) => ({ ...Object.fromEntries(current), [SPENDING_PARAM]: 'all' }), {
      replace: true,
    });

  // The panels stay mounted under the loader, so all their requests go out at once and not after the first one.
  return (
    <>
      {loading && <BrandLoader area="section" />}
      <div className={cn(styles.page, loading && styles.waiting)}>
        <div className={styles.top}>
          <MainCardPanel onSelectCard={showCard} />
          <SpendingPanel
            card={card}
            cardOnly={cardOnly}
            onCardOnlyChange={(only) => (only && card ? showCard(card.id) : showAll())}
          />
        </div>

        <div className={styles.bottom}>
          <RecentOperations />
          <div className={styles.column}>
            <CurrencyAccountsPanel />
            <SavingsPanel />
            <CashbackPanel />
            <BankRatesPanel />
          </div>
        </div>
      </div>
    </>
  );
}
