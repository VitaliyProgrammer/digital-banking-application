import { rateText } from './rateText';

describe('rateText', () => {
  it('names the price of the foreign currency when it is sold', () => {
    expect(rateText({ fromCurrency: 'USD', toCurrency: 'UAH', rate: 41.35 }, 'uk')).toBe(
      '1\u00A0USD = 41,35\u00A0UAH',
    );
  });

  it('turns the rate over when hryvnias are sold', () => {
    expect(rateText({ fromCurrency: 'UAH', toCurrency: 'USD', rate: 0.0238663484 }, 'uk')).toBe(
      '1\u00A0USD = 41,90\u00A0UAH',
    );
  });

  it('keeps four digits between two foreign currencies', () => {
    expect(rateText({ fromCurrency: 'EUR', toCurrency: 'USD', rate: 1.1408114558 }, 'uk')).toBe(
      '1\u00A0EUR = 1,1408\u00A0USD',
    );
  });
});
