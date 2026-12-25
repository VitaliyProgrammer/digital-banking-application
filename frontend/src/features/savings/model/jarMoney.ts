/** What is drawn for some money: notes for the whole part, coins for the cents. */
export interface Cash {
  notes: number;
  coins: number;
}

/** The jar is drawn full with this many notes; there is still room for money, only not in the picture. */
export const FULL_JAR = 34;

/** So many coins cover the bottom from wall to wall. */
export const FULL_ROW = 5;

/** [up to this amount, notes that fly]. The sums are the same in every currency. */
const FLYING_NOTES: [number, number][] = [
  [1.99, 1],
  [100, 2],
  [500, 3],
  [1_000, 5],
  [5_000, 10],
  [7_000, 11],
];
const MOST_FLYING_NOTES = 12;

/** [balance, notes in the jar], a straight line between two points. A jar grows by about what a deposit throws in. */
const LYING_NOTES: [number, number][] = [
  [1.99, 1],
  [100, 2],
  [500, 3],
  [1_000, 5],
  [5_000, 10],
  [7_000, 12],
  [15_000, FULL_JAR],
];

/** In cents: the difference of two balances may come as 499.99999999. */
const inCents = (amount: number) => Math.round(amount * 100);

/** The cents of the sum: up to a quarter one coin, up to a half two, above it three. */
function coinsOf(amount: number): number {
  const cents = inCents(amount) % 100;
  if (cents === 0) {
    return 0;
  }
  if (cents <= 25) {
    return 1;
  }
  return cents <= 50 ? 2 : 3;
}

/** What flies into the jar with a deposit, or out of it with a withdrawal. */
export function flyingCash(amount: number): Cash {
  const exact = inCents(amount) / 100;
  const notes = FLYING_NOTES.find(([upTo]) => exact <= upTo)?.[1] ?? MOST_FLYING_NOTES;
  return { notes: exact < 1 ? 0 : notes, coins: coinsOf(amount) };
}

/** What lies in the jar. A picture of the balance, not a progress to a goal. */
export function lyingCash(balance: number): Cash {
  const coins = coinsOf(balance);
  if (inCents(balance) < 100) {
    return { notes: 0, coins };
  }
  const next = LYING_NOTES.findIndex(([upTo]) => balance <= upTo);
  const [toBalance, toNotes] = LYING_NOTES[next] ?? [balance, FULL_JAR];
  const [fromBalance, fromNotes] = LYING_NOTES[next - 1] ?? [0, toNotes];
  const share = (balance - fromBalance) / (toBalance - fromBalance);
  return { notes: next < 0 ? FULL_JAR : Math.ceil(fromNotes + (toNotes - fromNotes) * share), coins };
}

/**
 * The coins that lie in the jar, so that they gather with every deposit. The balance alone cannot tell it: after 0.50 and
 * 0.50 there are no cents in it. Still, an empty jar has no coins, and cents are never without one.
 */
export function keepCoins(coins: number, balance: number): number {
  if (balance <= 0) {
    return 0;
  }
  return Math.min(Math.max(coins, coinsOf(balance) > 0 ? 1 : 0), FULL_ROW);
}

export interface Turn {
  /** Its place in the queue of flying things. */
  order: number;
  /** Otherwise it only appears or disappears, together with the one that flies in this turn. */
  flies: boolean;
}

/** Shares the changed notes of the jar among the flying ones: a big deposit adds more notes than it throws in. */
export function turnsOf(changed: number, flying: number): Turn[] {
  return Array.from({ length: changed }, (_, index) => {
    if (changed <= flying) {
      return { order: index, flies: true };
    }
    const order = Math.floor((index * flying) / changed);
    return { order, flies: Math.floor(((index + 1) * flying) / changed) > order };
  });
}
