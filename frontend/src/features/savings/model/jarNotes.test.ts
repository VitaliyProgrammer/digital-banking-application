import { depositNotes, FULL_JAR, jarNotes } from './jarNotes';

describe('jarNotes', () => {
  it('draws an empty jar only when there is no money', () => {
    expect(jarNotes(0, 'UAH')).toBe(0);
    expect(jarNotes(0.01, 'UAH')).toBeGreaterThan(0);
  });

  it('adds notes with the balance until the jar is full', () => {
    const counts = [100, 1_000, 18_400, 10_000_000].map((balance) => jarNotes(balance, 'UAH'));
    expect(counts).toEqual([...counts].sort((one, other) => one - other));
    expect(new Set(counts).size).toBe(counts.length);
    expect(counts.at(-1)).toBe(FULL_JAR);
    expect(jarNotes(20_000_000, 'UAH')).toBe(FULL_JAR);
  });
});

describe('depositNotes', () => {
  it('throws in more notes for a bigger deposit', () => {
    const counts = [50, 499.99, 500, 1_000, 5_000, 20_000].map((amount) => depositNotes(amount, 'UAH'));
    expect(counts).toEqual([2, 4, 7, 11, 16, 22]);
    expect(depositNotes(1_000_000, 'UAH')).toBe(22);
  });

  it('counts a deposit in a foreign currency by its own steps', () => {
    expect(depositNotes(25, 'USD')).toBe(depositNotes(1_000, 'UAH'));
  });

  it('is not misled by the difference of two balances', () => {
    expect(depositNotes(1_100.1 - 600.1, 'UAH')).toBe(7);
  });
});
