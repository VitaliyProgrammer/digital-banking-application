import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { kyivToday } from '@/shared/lib/kyivTime';
import { useNow } from '@/shared/lib/useNow';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage } from '@/shared/ui/Panel/Panel';
import { cashbackMonths, monthPeriod, type Month } from '../model/months';
import { useCashback } from '../model/queries';
import { CashbackItems } from '../ui/CashbackItems';
import { CashbackMonth } from '../ui/CashbackMonth';
import { CashbackRates } from '../ui/CashbackRates';
import styles from './CashbackPage.module.css';

const MONTH_PARAM = 'month';

/** Cashback month by month. The chosen month is in the address: /cashback?month=2026-11. */
export function CashbackPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const months = cashbackMonths(kyivToday(useNow()));

  // Anything else in the address, a month of the future included, opens the current month.
  const asked = months.findIndex((month) => monthPeriod(month) === searchParams.get(MONTH_PARAM));
  const index = Math.max(asked, 0);
  const month = months[index] as Month;
  const cashback = useCashback(monthPeriod(month));

  if (cashback.isError) {
    return (
      <Panel className={styles.message}>
        <PanelMessage>{t('cashback.loadFailed')}</PanelMessage>
      </Panel>
    );
  }

  if (!cashback.data) {
    return <BrandLoader area="section" />;
  }

  const stepTo = (target: Month | undefined) =>
    target && (() => setSearchParams({ [MONTH_PARAM]: monthPeriod(target) }, { replace: true }));

  return (
    <div className={styles.page}>
      <div className={cn(styles.main, cashback.isPlaceholderData && styles.stale)}>
        <CashbackMonth
          cashback={cashback.data}
          month={month}
          isCurrent={index === 0}
          onEarlier={stepTo(months[index + 1])}
          onLater={stepTo(months[index - 1])}
        />
        <CashbackItems items={cashback.data.items} />
      </div>
      <CashbackRates rates={cashback.data.rates} />
    </div>
  );
}
