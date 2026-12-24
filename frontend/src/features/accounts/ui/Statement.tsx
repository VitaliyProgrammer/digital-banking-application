import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { groupByKyivDay } from '@/shared/lib/kyivDays';
import { formatTime } from '@/shared/lib/kyivTime';
import { useDayTitle } from '@/shared/lib/useDayTitle';
import { Button } from '@/shared/ui/Button/Button';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import type { Account } from '../api/accountsApi';
import { useStatement } from '../model/queries';
import { OperationRow } from './OperationRow';
import styles from './Statement.module.css';

interface StatementProps {
  /** An account or a savings jar: both have a statement in the bank. */
  account: Pick<Account, 'id' | 'currency'>;
  /** What to say while there are no operations yet. */
  emptyText?: string;
}

/** The whole history of an account, by Kyiv days, newest first. */
export function Statement({ account, emptyText }: StatementProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const dayTitle = useDayTitle();
  const statement = useStatement(account.id);

  return (
    <Panel className={styles.panel}>
      <div className={styles.header}>
        <PanelTitle>{t('accounts.statement.title')}</PanelTitle>
      </div>

      {statement.isError && (
        <div className={styles.message}>
          <PanelMessage>{t('accounts.statement.loadFailed')}</PanelMessage>
        </div>
      )}

      {statement.data?.length === 0 && (
        <div className={styles.message}>
          <PanelMessage>{emptyText ?? t('accounts.statement.empty')}</PanelMessage>
        </div>
      )}

      {statement.data && statement.data.length > 0 && (
        <div className={styles.days}>
          {groupByKyivDay(statement.data, ({ createdAt }) => createdAt).map(({ key, day, entries }) => (
            <section key={key} aria-labelledby={`day-${key}`}>
              <h3 id={`day-${key}`} className={styles.day}>
                {dayTitle(day)}
              </h3>
              <ul className={styles.list}>
                {entries.map((entry) => (
                  <OperationRow
                    key={`${entry.transactionId}-${entry.direction}`}
                    entry={entry}
                    currency={account.currency}
                    time={formatTime(new Date(entry.createdAt), language)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {statement.hasNextPage && (
        <div className={styles.more}>
          <Button
            variant="soft"
            loading={statement.isFetchingNextPage}
            onClick={() => void statement.fetchNextPage()}
          >
            {t('accounts.statement.more')}
          </Button>
        </div>
      )}
    </Panel>
  );
}
