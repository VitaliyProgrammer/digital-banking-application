import { jarLevel } from './jarLevel';

describe('jarLevel', () => {
  it('draws an empty jar only when there is no money', () => {
    expect(jarLevel(0, 'UAH')).toBe(0);
    expect(jarLevel(0.01, 'UAH')).toBeGreaterThan(0.1);
  });

  it('rises with the balance and never overflows', () => {
    const levels = [100, 1_000, 18_400, 10_000_000].map((balance) => jarLevel(balance, 'UAH'));
    expect(levels).toEqual([...levels].sort((one, other) => one - other));
    expect(new Set(levels).size).toBe(levels.length);
    expect(levels.at(-1)).toBe(0.9);
  });
});
