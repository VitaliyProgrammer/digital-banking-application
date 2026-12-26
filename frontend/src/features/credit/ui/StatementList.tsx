import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatDayMonth, monthName, parseIsoDate } from '@/shared/lib/kyivTime';
import { formatMoney, sumMoney } from '@/shared/lib/money';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { CreditStatement, CreditStatementStatus } from '../api/creditLineApi';
import { useCreditStatements } from '../model/queries';
import styles from './CreditPanels.module.css';

const STATUS_COLORS: Record<CreditStatementStatus, ComponentProps<typeof Pill>['colors']> = {
  OPEN: { background: 'var(--pill-mobile)', color: 'var(--pill-mobile-text)' },
  PAID: { background: 'var(--pill-savings)', color: 'var(--pill-savings-text)' },
  MINIMUM_PAID: { background: 'var(--pill-utilities)', color: 'var(--pill-utilities-text)' },
  OVERDUE: { background: 'var(--color-danger-tint)', color: 'var(--color-danger)' },
};

/** Month by month: what was owed, how it was repaid and what it cost. */
export function StatementList() {
  const { t } = useTranslation();
  const statements = useCreditStatements();

  const content = () => {
    if (statements.isError) {
      return <PanelMessage>{t('credit.statements.loadFailed')}</PanelMessage>;
    }
    if (!statements.data) {
      return <BrandLoader area="section" />;
    }
    if (statements.data.length === 0) {
      return <PanelMessage>{t('credit.statements.empty')}</PanelMessage>;
    }
    return (
      <ul className={styles.statements}>
        {statements.data.map((statement) => (
          <StatementRow key={statement.period} statement={statement} />
        ))}
      </ul>
    );
  };

  return (
    <Panel className={styles.panel}>
      <PanelTitle>{t('credit.statements.title')}</PanelTitle>
      {content()}
    </Panel>
  );
}

function StatementRow({ statement }: { statement: CreditStatement }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const [year, month] = statement.period.split('-');
  const name = monthName(Number(month), language);
  const charged = sumMoney([statement.interest ?? 0, statement.lateFee ?? 0]);
  const money = (amount: number) => formatMoney(amount, 'UAH', language);

  const details: string[] = [t('credit.statements.debt', { amount: money(statement.closingDebt) })];
  if (statement.status === 'OPEN') {
    const date = formatDayMonth(parseIsoDate(statement.dueDate), language);
    details.push(
      t('credit.statements.due', { date }),
      t('credit.statements.minimum', { amount: money(statement.minimumPayment) }),
    );
  }

  if (charged > 0) {
    details.push(t('credit.statements.charged', { amount: money(charged) }));
  }

  return (
    <li className={styles.statement}>
      <span className={styles.statementText}>
        <span className={styles.name}>{`${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`}</span>
        <span className={styles.detail}>{details.join(' · ')}</span>
      </span>
      <Pill colors={STATUS_COLORS[statement.status]}>
        {t(`credit.statements.statuses.${statement.status}`)}
      </Pill>
    </li>
  );
}
