import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth/model/AuthContext';
import type { Card } from '@/features/cards/api/cardsApi';
import { BankCard } from '@/features/cards/ui/BankCard';
import { currentLanguage } from '@/shared/i18n/i18n';
import { ibanHalves } from '@/shared/lib/iban';
import { formatDayMonth, parseIsoDate } from '@/shared/lib/kyivTime';
import { cardholderName } from '@/shared/lib/transliterate';
import { AnimatedMoney } from '@/shared/ui/AnimatedMoney/AnimatedMoney';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';
import { CopyButton } from '@/shared/ui/CopyButton/CopyButton';
import { Iban } from '@/shared/ui/Iban/Iban';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import type { Business } from '../api/businessApi';
import styles from './BusinessPanels.module.css';

/** The card, the money on the business account and what the sole proprietor is registered with. */
export function BusinessSummary({ business, card }: { business: Business; card: Card | undefined }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const user = useCurrentUser();
  const registered = parseIsoDate(business.registeredOn);
  const [ibanStart, ibanEnd] = ibanHalves(business.businessAccountNumber);

  return (
    <Panel className={styles.summary}>
      {card && (
        <div className={styles.cardColumn}>
          <BankCard card={card} currency="UAH" holderName={cardholderName(user.firstName, user.lastName)} />
          <div className={styles.links}>
            {card.status === 'ACTIVE' && (
              <ButtonLink to={`/transfers?card=${card.id}`}>{t('business.transfer')}</ButtonLink>
            )}
            <ButtonLink variant="soft" to={`/cards?card=${card.id}`}>
              {t('business.manageCard')}
            </ButtonLink>
          </div>
        </div>
      )}

      <div className={styles.about}>
        <div>
          <PanelTitle>{business.name}</PanelTitle>
          <p className={styles.amount}>
            <AnimatedMoney name="business-balance" amount={business.businessBalance} currency="UAH" />
          </p>
          <p className={styles.note}>{t('business.balanceNote')}</p>
        </div>

        <dl className={styles.facts}>
          <div className={styles.wide}>
            <dt className={styles.ibanLabel}>
              {t('accounts.details.iban')}
              <CopyButton text={business.businessAccountNumber} label={t('accounts.details.copyIban')} />
            </dt>
            <dd className={styles.iban}>
              <span className={styles.half}>
                <Iban>{ibanStart}</Iban>
              </span>{' '}
              <span className={styles.half}>{ibanEnd}</span>
            </dd>
          </div>
          <div>
            <dt>{t('business.taxes.title')}</dt>
            <dd>
              {t(`business.groups.${business.taxGroup}`)}
              {business.vatPayer && `, ${t('business.withVat')}`}
            </dd>
          </div>
          <div>
            <dt>{t('business.fields.taxId')}</dt>
            <dd>{business.taxId}</dd>
          </div>
          <div>
            <dt>{t('business.fields.kved')}</dt>
            <dd>{business.kvedCodes.join(', ')}</dd>
          </div>
          <div>
            <dt>{t('business.fields.registeredOn')}</dt>
            <dd>{`${formatDayMonth(registered, language)} ${registered.year}`}</dd>
          </div>
        </dl>
      </div>
    </Panel>
  );
}
