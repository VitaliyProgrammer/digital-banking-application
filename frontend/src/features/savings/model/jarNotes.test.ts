import { FULL_JAR, jarNotes } from './jarNotes';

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
