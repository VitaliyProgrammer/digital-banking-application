import type { CreditLine } from '../api/creditLineApi';
import { daysUntil, repayments } from './repayment';

const line = (sums: Partial<CreditLine>) =>
  ({ leftForMinimumPayment: 0, leftToRepayInterestFree: 0, debt: 0, ...sums }) as CreditLine;

describe('repayments', () => {
  it('offers the minimum, the interest-free sum and the whole debt', () => {
    expect(
      repayments(line({ leftForMinimumPayment: 100, leftToRepayInterestFree: 1500, debt: 2000 })).map(
        ({ kind }) => kind,
      ),
    ).toEqual(['minimum', 'interestFree', 'all']);
  });

  it('does not offer the same sum twice', () => {
    expect(repayments(line({ leftForMinimumPayment: 80, leftToRepayInterestFree: 80, debt: 80 }))).toEqual([
      { kind: 'all', amount: 80 },
    ]);
  });

  it('offers nothing without a debt', () => {
    expect(repayments(line({}))).toEqual([]);
  });
});

describe('daysUntil', () => {
  it('counts calendar days over the end of a year', () => {
    expect(daysUntil({ year: 2026, month: 12, day: 26 }, { year: 2027, month: 1, day: 31 })).toBe(36);
    expect(daysUntil({ year: 2026, month: 12, day: 31 }, { year: 2026, month: 12, day: 31 })).toBe(0);
  });
});
