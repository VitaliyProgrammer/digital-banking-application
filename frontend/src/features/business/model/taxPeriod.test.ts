import { taxPeriodName } from './taxPeriod';

describe('taxPeriodName', () => {
  it('names quarters and months', () => {
    expect(taxPeriodName('2026-Q4', 'uk')).toBe('IV квартал 2026');
    expect(taxPeriodName('2026-Q4', 'en')).toBe('Q4 2026');
    expect(taxPeriodName('2026-11', 'uk')).toBe('Листопад 2026');
  });
});
