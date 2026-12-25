import type { Card } from '../api/cardsApi';

/** The universal card is the client's main one, so it leads every list; the rest stay as the bank sent them, by date. */
export function universalFirst(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => Number(b.type === 'UNIVERSAL') - Number(a.type === 'UNIVERSAL'));
}
