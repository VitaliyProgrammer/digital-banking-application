import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { groupByKyivDay } from '@/shared/lib/kyivDays';
import { useDayTitle } from '@/shared/lib/useDayTitle';
import { BrandLoader } from '@/shared/ui/BrandLoader/BrandLoader';
import { Button } from '@/shared/ui/Button/Button';
import { Panel, PanelMessage, PanelTitle } from '@/shared/ui/Panel/Panel';
import { SegmentedControl } from '@/shared/ui/SegmentedControl/SegmentedControl';
import { SelectField } from '@/shared/ui/SelectField/SelectField';
import type { Receipt, ReceiptKind } from '../api/receiptsApi';
import { useReceipts } from '../model/queries';
import { useReceiptCards } from '../model/useReceiptCards';
import { ReceiptRow } from '../ui/ReceiptRow';
import { ReceiptViewer } from '../ui/ReceiptViewer';
import styles from './ReceiptsPage.module.css';

const KIND_PARAM = 'kind';
const CARD_PARAM = 'card';
const KINDS: readonly ReceiptKind[] = ['BILLS', 'TRANSFERS', 'TOP_UPS', 'EXCHANGE', 'SAVINGS', 'TAXES'];

/** Every receipt the bank ever gave the client, to look at or download again. The filters are in the address. */
export function ReceiptsPage() {
  const { t } = useTranslation();
  const dayTitle = useDayTitle();
  const [searchParams, setSearchParams] = useSearchParams();
  const kind = KINDS.find((option) => option === searchParams.get(KIND_PARAM));
  const cardId = searchParams.get(CARD_PARAM) ?? undefined;
  const receipts = useReceipts({ kind, cardId });
  const cards = useReceiptCards();
  const [viewed, setViewed] = useState<Receipt | null>(null);

  const filterBy = (param: string, value: string | undefined) =>
    setSearchParams(
      (params) => {
        if (value) {
          params.set(param, value);
        } else {
          params.delete(param);
        }
        return params;
      },
      { replace: true },
    );

  return (
    <Panel className={styles.panel}>
      <div className={styles.head}>
        <PanelTitle>{t('receipts.title')}</PanelTitle>
        <p className={styles.subtitle}>{t('receipts.subtitle')}</p>
        <SegmentedControl
          className={styles.kinds}
          name="receipt-kind"
          aria-label={t('receipts.kind')}
          segments={(['ALL', ...KINDS] as const).map((value) => ({
            value,
            label: t(`receipts.kinds.${value}`),
          }))}
          value={kind ?? 'ALL'}
          onChange={(value) => filterBy(KIND_PARAM, value === 'ALL' ? undefined : value)}
        />
        {cards.length > 0 && (
          <div className={styles.card}>
            <SelectField
              label={t('receipts.card')}
              placeholder={t('receipts.allCards')}
              options={cards}
              value={cardId ?? ''}
              onChange={(event) => filterBy(CARD_PARAM, event.target.value)}
            />
          </div>
        )}
      </div>

      {receipts.isPending && <BrandLoader area="section" />}
      {receipts.isError && (
        <div className={styles.message}>
          <PanelMessage>{t('receipts.loadFailed')}</PanelMessage>
        </div>
      )}
      {receipts.data?.length === 0 && (
        <div className={styles.message}>
          <PanelMessage>{t(kind || cardId ? 'receipts.emptyKind' : 'receipts.empty')}</PanelMessage>
        </div>
      )}

      {groupByKyivDay(receipts.data ?? [], ({ completedAt }) => completedAt).map(({ key, day, entries }) => (
        <section key={key} aria-labelledby={`receipts-${key}`}>
          <h3 id={`receipts-${key}`} className={styles.day}>
            {dayTitle(day)}
          </h3>
          <ul className={styles.list}>
            {entries.map((receipt) => (
              <ReceiptRow key={receipt.paymentId} receipt={receipt} onView={() => setViewed(receipt)} />
            ))}
          </ul>
        </section>
      ))}

      {receipts.hasNextPage && (
        <div className={styles.more}>
          <Button
            variant="soft"
            loading={receipts.isFetchingNextPage}
            onClick={() => void receipts.fetchNextPage()}
          >
            {t('receipts.more')}
          </Button>
        </div>
      )}

      {viewed && <ReceiptViewer receipt={viewed} onClose={() => setViewed(null)} />}
    </Panel>
  );
}
