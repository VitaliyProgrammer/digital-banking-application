import { CashbackPanel } from '@/features/cashback/ui/CashbackPanel';
import { SpendingPanel } from '@/features/spending/ui/SpendingPanel';
import { cn } from '@/shared/lib/cn';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { useMainAccount } from '../model/useMainAccount';
import { MainCardPanel } from '../ui/MainCardPanel';
import { RecentOperations } from '../ui/RecentOperations';
import { BankRatesPanel, CurrencyAccountsPanel, SavingsPanel } from '../ui/SidePanels';
import styles from './HomePage.module.css';

/** The home screen of the approved mockup: the card and the spending on top, operations and the rest below. */
export function HomePage() {
  const loading = useMainAccount().status === 'loading';

  // The panels stay mounted under the loader, so all their requests go out at once and not after the first one.
  return (
    <>
      {loading && <BrandLoader area="section" />}
      <div className={cn(styles.page, loading && styles.waiting)}>
        <div className={styles.top}>
          <MainCardPanel />
          <SpendingPanel />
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
