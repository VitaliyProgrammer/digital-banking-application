import { useTranslation } from 'react-i18next';
import type { Account } from '@/features/accounts/api/accountsApi';
import { accountName } from '@/features/accounts/model/clientAccounts';
import type { Card } from '@/features/cards/api/cardsApi';
import { ibanHalves } from '@/shared/lib/iban';
import { CopyButton } from '@/shared/ui/CopyButton/CopyButton';
import { Iban } from '@/shared/ui/Iban/Iban';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import styles from './OwnRequisites.module.css';

/** The other way round: the client's own IBANs, ready to be sent to whoever is transferring money to them. */
export function OwnRequisites({ accounts, cards }: { accounts: Account[]; cards: Card[] }) {
  const { t } = useTranslation();

  if (accounts.length === 0) {
    return null;
  }

  return (
    <Panel className={styles.panel}>
      <div>
        <PanelTitle>{t('transfers.requisites.title')}</PanelTitle>
        <p className={styles.subtitle}>{t('transfers.requisites.subtitle')}</p>
      </div>

      <ul className={styles.list}>
        {accounts.map((account) => {
          const [start, end] = ibanHalves(account.number);
          return (
            <li key={account.id} className={styles.item}>
              {/* The copy button sits by the name, so the whole IBAN keeps its line under it. */}
              <div className={styles.name}>
                {accountName(account, cards, t)}
                <CopyButton text={account.number} label={t('accounts.details.copyIban')} />
              </div>
              <div className={styles.iban}>
                <span className={styles.half}>
                  <Iban>{start}</Iban>
                </span>{' '}
                <span className={styles.half}>{end}</span>
              </div>
              {account.currency !== 'UAH' && (
                <p className={styles.hint}>{t(`transfers.requisites.countryHint.${account.currency}`)}</p>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
