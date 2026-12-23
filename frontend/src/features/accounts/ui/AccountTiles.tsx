import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { useRequestErrorText } from '@/shared/lib/forms';
import { shortIban } from '@/shared/lib/iban';
import { formatMoney, type Currency } from '@/shared/lib/money';
import { CurrencyTiles, type CurrencyTile } from '@/shared/ui/CurrencyTiles/CurrencyTiles';
import { Iban } from '@/shared/ui/Iban/Iban';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { Account } from '../api/accountsApi';
import { useOpenAccount } from '../model/queries';
import styles from './AccountTiles.module.css';

interface AccountTilesProps {
  accounts: Record<Currency, Account | undefined>;
  selected: Currency;
  onSelect: (currency: Currency) => void;
}

/** One tile per currency: an opened account to choose, or an offer to open one. */
export function AccountTiles({ accounts, selected, onSelect }: AccountTilesProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const requestErrorText = useRequestErrorText();
  const openAccount = useOpenAccount();

  const tile = (account: Account | undefined): CurrencyTile | undefined => {
    if (!account) {
      return undefined;
    }
    const creditLimit = account.creditLimit ?? 0;
    return {
      balance: account.balance,
      note:
        creditLimit > 0 &&
        t('accounts.creditLimit', {
          amount: formatMoney(creditLimit, account.currency, language, { wholeIfRound: true }),
        }),
      footer: (
        <>
          <span className={styles.iban}>
            <Iban>{shortIban(account.number)}</Iban>
          </span>
          {account.status !== 'ACTIVE' && (
            <Pill colors={{ background: 'var(--color-danger-tint)', color: 'var(--color-danger)' }}>
              {t(`accounts.statuses.${account.status}`)}
            </Pill>
          )}
        </>
      ),
    };
  };

  return (
    <CurrencyTiles
      aria-label={t('accounts.list')}
      names={{ UAH: t('accounts.names.UAH'), USD: t('accounts.names.USD'), EUR: t('accounts.names.EUR') }}
      tiles={{ UAH: tile(accounts.UAH), USD: tile(accounts.USD), EUR: tile(accounts.EUR) }}
      selected={selected}
      onSelect={onSelect}
      offer={{
        text: t('accounts.notOpened'),
        action: t('accounts.open'),
        pending: openAccount.isPending ? openAccount.variables : undefined,
        error: openAccount.isError ? requestErrorText(openAccount.error) : undefined,
        onOpen: (currency) => openAccount.mutate(currency, { onSuccess: () => onSelect(currency) }),
      }}
    />
  );
}
