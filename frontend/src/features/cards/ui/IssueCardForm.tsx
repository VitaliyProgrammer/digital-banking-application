import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Account } from '@/features/accounts/api/accountsApi';
import { ACCOUNT_CURRENCIES } from '@/features/accounts/model/clientAccounts';
import { cn } from '@/shared/lib/cn';
import { useRequestErrorText } from '@/shared/lib/forms';
import type { Currency } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button/Button';
import { FormAlert } from '@/shared/ui/FormAlert/FormAlert';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import type { Card, IssuableCardType } from '../api/cardsApi';
import { useIssueCard } from '../model/queries';
import { CardPreview } from './CardPreview';
import styles from './IssueCardForm.module.css';

const ISSUABLE: readonly IssuableCardType[] = ['UNIVERSAL', 'PAYROLL', 'STUDENT', 'VIRTUAL'];

interface IssueCardFormProps {
  /** They know the currency of every card. */
  accounts: Account[];
  cards: Card[];
  onIssued: (card: Card) => void;
}

/** Any type in any currency: the bank serves clients of different countries. One open card of a type in each currency, each with an account of its own. */
export function IssueCardForm({ accounts, cards, onIssued }: IssueCardFormProps) {
  const { t } = useTranslation();
  const requestErrorText = useRequestErrorText();
  const issueCard = useIssueCard();
  const [wanted, setWanted] = useState<IssuableCardType>('UNIVERSAL');
  const [currency, setCurrency] = useState<Currency>('UAH');

  const currencyOf = (card: Card) => accounts.find(({ id }) => id === card.accountId)?.currency;
  const isHeld = (option: IssuableCardType) =>
    cards.some((card) => card.type === option && currencyOf(card) === currency && card.status !== 'CLOSED');
  const type = isHeld(wanted) ? ISSUABLE.find((option) => !isHeld(option)) : wanted;

  return (
    <Panel className={styles.panel}>
      <PanelTitle className={styles.title}>{t('cards.issue.title')}</PanelTitle>
      <CardPreview type={type ?? wanted} currency={currency} />

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (type) {
            issueCard.mutate({ type, currency }, { onSuccess: onIssued });
          }
        }}
      >
        {issueCard.isError && <FormAlert tone="error">{requestErrorText(issueCard.error)}</FormAlert>}

        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t('cards.issue.currency')}</legend>
          <SegmentedControl
            name="currency"
            segments={ACCOUNT_CURRENCIES.map((option) => ({ value: option, label: option }))}
            value={currency}
            onChange={setCurrency}
          />
          <p className={styles.hint}>{t('cards.issue.newAccount')}</p>
        </fieldset>

        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t('cards.issue.type')}</legend>
          <div className={styles.options}>
            {ISSUABLE.map((option) => (
              <label
                key={option}
                className={cn(styles.option, option === type && styles.chosen, isHeld(option) && styles.held)}
              >
                <input
                  type="radio"
                  name="type"
                  className={styles.radio}
                  checked={option === type}
                  disabled={isHeld(option)}
                  onChange={() => setWanted(option)}
                />
                <span className={styles.thumb} data-card-type={option} aria-hidden="true" />
                <span className={styles.optionText}>
                  <span className={styles.optionName}>{t(`cards.types.${option}`)}</span>
                  <span className={styles.optionNote}>
                    {isHeld(option)
                      ? t('cards.issue.held', { currency })
                      : t(`cards.issue.descriptions.${option}`)}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Button type="submit" className={styles.submit} disabled={!type} loading={issueCard.isPending}>
          {t('cards.issue.submit')}
        </Button>
      </form>
    </Panel>
  );
}
