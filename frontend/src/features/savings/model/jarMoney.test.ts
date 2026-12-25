import { flyingCash, FULL_JAR, FULL_ROW, keepCoins, lyingCash, turnsOf } from './jarMoney';

describe('flyingCash', () => {
  it.each([
    [1, 1],
    [1.99, 1],
    [2, 2],
    [100, 2],
    [100.01, 3],
    [500, 3],
    [1_000, 5],
    [5_000, 10],
    [7_000, 11],
    [7_001, 12],
    [1_000_000, 12],
  ])('throws in for %d as many notes as %d', (amount, notes) => {
    expect(flyingCash(amount).notes).toBe(notes);
  });

  it.each([
    [0.1, 1],
    [0.25, 1],
    [0.3, 2],
    [0.5, 2],
    [0.8, 3],
    [0.99, 3],
  ])('throws in for %d only coins: %d', (amount, coins) => {
    expect(flyingCash(amount)).toEqual({ notes: 0, coins });
  });

  it('adds coins to the notes for the cents of a bigger sum', () => {
    expect(flyingCash(1.5)).toEqual({ notes: 1, coins: 2 });
  });

  it('is not misled by the difference of two balances', () => {
    expect(flyingCash(1_100.1 - 600.1)).toEqual({ notes: 3, coins: 0 });
  });
});

describe('lyingCash', () => {
  it('draws an empty jar only when there is no money', () => {
    expect(lyingCash(0)).toEqual({ notes: 0, coins: 0 });
    expect(lyingCash(0.01)).toEqual({ notes: 0, coins: 1 });
  });

  it('adds notes with the balance until the jar is full', () => {
    const notes = [1, 2, 100, 500, 1_000, 5_000, 7_000, 15_000, 20_000_000].map(
      (balance) => lyingCash(balance).notes,
    );
    expect(notes).toEqual([1, 2, 2, 3, 5, 10, 12, FULL_JAR, FULL_JAR]);
  });
});

describe('keepCoins', () => {
  it('lets the coins gather until they cover the bottom', () => {
    expect(keepCoins(4, 1)).toBe(4);
    expect(keepCoins(FULL_ROW + 2, 10)).toBe(FULL_ROW);
  });

  it('leaves no coins in an empty jar, and at least one for the cents', () => {
    expect(keepCoins(3, 0)).toBe(0);
    expect(keepCoins(-1, 5)).toBe(0);
    expect(keepCoins(-1, 5.3)).toBe(1);
  });
});

describe('turnsOf', () => {
  it('lets every note fly when there are enough turns', () => {
    expect(turnsOf(2, 5)).toEqual([
      { order: 0, flies: true },
      { order: 1, flies: true },
    ]);
  });

  it('lets one note of every turn fly when the jar grows by more notes than are thrown in', () => {
    const turns = turnsOf(FULL_JAR, 12);
    expect(turns.filter((turn) => turn.flies).map((turn) => turn.order)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
  });

  it('lets nothing fly when only coins are thrown in', () => {
    expect(turnsOf(2, 0)).toEqual([
      { order: 0, flies: false },
      { order: 0, flies: false },
    ]);
  });
});
