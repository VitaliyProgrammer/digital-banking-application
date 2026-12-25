import { useTranslation } from 'react-i18next';
import type { Card } from '@/features/cards/api/cardsApi';
import { printedNumber } from '@/features/cards/model/cardNumber';
import { CardPicture } from '@/features/cards/ui/CardPicture';
import { currentLanguage } from '@/shared/i18n/i18n';
import { useRequestErrorText } from '@/shared/lib/forms';
import { shortIban } from '@/shared/lib/iban';
import { formatMoney } from '@/shared/lib/money';
import {
  CurrencyTiles,
  type CurrencyTile,
  type CurrencyTileContent,
} from '@/shared/ui/CurrencyTiles/CurrencyTiles';
import { Iban } from '@/shared/ui/Iban/Iban';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { Account } from '../api/accountsApi';
import { ACCOUNT_CURRENCIES, accountName, cardOfAccount } from '../model/clientAccounts';
import { useOpenAccount } from '../model/queries';
import styles from './AccountTiles.module.css';

interface AccountTilesProps {
  /** The everyday accounts. */
  accounts: Account[];
  cards: Card[];
  selected: string | undefined;
  onSelect: (accountId: string) => void;
}

/** Every account to choose, drawn as its card, and an offer to open one in a currency the client does not have. */
export function AccountTiles({ accounts, cards, selected, onSelect }: AccountTilesProps) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const requestErrorText = useRequestErrorText();
  const openAccount = useOpenAccount();

  const content = (account: Account): CurrencyTileContent => {
    const creditLimit = account.creditLimit ?? 0;
    const card = cardOfAccount(cards, account.id);
    return {
      picture: card && (
        <CardPicture
          type={card.type}
          currency={account.currency}
          number={printedNumber(card.maskedNumber)}
          listed
          chosen={account.id === selected}
          inactive={card.status !== 'ACTIVE'}
        />
      ),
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
      tiles={ACCOUNT_CURRENCIES.flatMap((currency): CurrencyTile[] => {
        const opened = accounts.filter((account) => account.currency === currency);
        return opened.length > 0
          ? opened.map((account) => ({
              id: account.id,
              currency,
              name: accountName(account, cards, t),
              content: content(account),
            }))
          : [{ id: currency, currency, name: t(`accounts.names.${currency}`), content: undefined }];
      })}
      selected={selected}
      onSelect={onSelect}
      offer={{
        text: t('accounts.notOpened'),
        action: t('accounts.open'),
        pending: openAccount.isPending ? openAccount.variables : undefined,
        error: openAccount.isError ? requestErrorText(openAccount.error) : undefined,
        onOpen: (currency) => openAccount.mutate(currency, { onSuccess: ({ id }) => onSelect(id) }),
      }}
    />
  );
}
