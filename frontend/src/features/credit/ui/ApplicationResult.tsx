import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { currentLanguage } from '@/shared/i18n/i18n';
import { formatDayMonth, kyivDayOf } from '@/shared/lib/kyivTime';
import { formatMoney } from '@/shared/lib/money';
import { Panel, PanelTitle } from '@/shared/ui/Panel/Panel';
import { Pill } from '@/shared/ui/Pill/Pill';
import type { CreditApplication, CreditApplicationStatus } from '../api/creditApplicationsApi';
import styles from './CreditPanels.module.css';

const STATUS_COLORS: Record<CreditApplicationStatus, ComponentProps<typeof Pill>['colors']> = {
  MANUAL_REVIEW: { background: 'var(--pill-utilities)', color: 'var(--pill-utilities-text)' },
  APPROVED: { background: 'var(--pill-savings)', color: 'var(--pill-savings-text)' },
  DECLINED: { background: 'var(--color-danger-tint)', color: 'var(--color-danger)' },
};

/** The bank's answer to the latest application, with the reasons in its own words. */
export function ApplicationResult({ application }: { application: CreditApplication }) {
  const { t } = useTranslation();
  const language = currentLanguage();
  const { status, reasons, decisionComment } = application;
  const why = decisionComment ? [...reasons, decisionComment] : reasons;

  return (
    <Panel className={styles.panel} aria-live="polite">
      <div className={styles.periodHead}>
        <PanelTitle>
          {t('credit.application.requested', {
            amount: formatMoney(application.requestedLimit, 'UAH', language, { wholeIfRound: true }),
            date: formatDayMonth(kyivDayOf(new Date(application.createdAt)), language),
          })}
        </PanelTitle>
        <Pill size="large" colors={STATUS_COLORS[status]}>
          {t(`credit.application.statuses.${status}`)}
        </Pill>
      </div>
      {status === 'MANUAL_REVIEW' && <p className={styles.note}>{t('credit.application.review')}</p>}
      {why.length > 0 && (
        <div>
          <h3 className={styles.name}>{t('credit.application.reasons')}</h3>
          <ul className={styles.reasons}>
            {why.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
      {status === 'DECLINED' && <p className={styles.note}>{t('credit.application.again')}</p>}
    </Panel>
  );
}
