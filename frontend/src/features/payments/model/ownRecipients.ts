import type { Card } from '@/features/cards/api/cardsApi';
import type { TransferSource } from '../ui/SourcePicker';

/** The client's other cards that can receive from this one: a transfer does not change the currency. */
export function ownRecipients(sources: TransferSource[], from: TransferSource): Card[] {
  return sources.flatMap(({ card, id, currency }) =>
    card && id !== from.id && currency === from.currency ? [card] : [],
  );
}
