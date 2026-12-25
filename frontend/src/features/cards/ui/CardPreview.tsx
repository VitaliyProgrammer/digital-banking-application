import type { Currency } from '@/shared/lib/money';
import type { IssuableCardType } from '../api/cardsApi';
import { CardPicture } from './CardPicture';

const NO_NUMBER_YET = '•••• •••• •••• ••••';

interface CardPreviewProps {
  type: IssuableCardType;
  currency: Currency;
}

/** The card the client is about to issue, in its own colours. */
export function CardPreview({ type, currency }: CardPreviewProps) {
  return <CardPicture type={type} currency={currency} number={NO_NUMBER_YET} />;
}
