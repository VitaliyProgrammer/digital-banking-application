import { formatUaPhone, normalizeUaPhone } from './phone';

describe('normalizeUaPhone', () => {
  it.each(['0671234567', '067 123 45 67', '+38 (067) 123-45-67', '380671234567'])(
    'understands %s',
    (typed) => {
      expect(normalizeUaPhone(typed)).toBe('380671234567');
    },
  );

  it.each(['', '67123456', '06712345678', '+48 601 234 567', '067 123 45 6a'])('refuses "%s"', (typed) => {
    expect(normalizeUaPhone(typed)).toBeNull();
  });
});

describe('formatUaPhone', () => {
  it('prints a number in groups and leaves an unfinished one alone', () => {
    expect(formatUaPhone('0671234567')).toBe('+380 67 123 45 67');
    expect(formatUaPhone('0671')).toBe('0671');
  });
});
