import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatIban } from '@/shared/lib/iban';
import { formatMoney } from '@/shared/lib/money';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Button } from '@/shared/ui/Button/Button';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { useTicketClient } from '../model/staffQueries';
import styles from './TicketClientPanel.module.css';

/** Who the client is and what they have in the bank. Hidden until it is needed: the bank writes down every look. */
export function TicketClientPanel({ ticketId }: { ticketId: string }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const [opened, setOpened] = useState(false);
  const { data, isError } = useTicketClient(ticketId, opened);

  return (
    <Panel className={styles.panel}>
      <div className={styles.header}>
        <div>
          <PanelTitle>{t('staffSupport.client.title')}</PanelTitle>
          <p className={styles.note}>{t('staffSupport.client.note')}</p>
        </div>
        {!opened && (
          <Button variant="soft" onClick={() => setOpened(true)}>
            {t('staffSupport.client.show')}
          </Button>
        )}
      </div>

      {opened && isError && <PanelMessage>{t('staffSupport.client.loadFailed')}</PanelMessage>}
      {opened && !data && !isError && <BrandLoader area="section" />}
      {data && (
        <>
          <p className={styles.name}>
            {data.client.firstName} {data.client.lastName}
            <span className={styles.email}>{data.client.email}</span>
          </p>
          <ul className={styles.accounts}>
            {data.accounts.map((account) => (
              <li key={account.id} className={styles.account}>
                <span>
                  <span className={styles.type}>{t(`staffSupport.client.accounts.${account.type}`)}</span>
                  <span className={styles.iban}>{formatIban(account.number)}</span>
                </span>
                <strong className={styles.balance}>
                  {formatMoney(account.balance, account.currency, language)}
                </strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
