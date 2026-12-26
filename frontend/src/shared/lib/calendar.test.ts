import { addDays, addMonths, dateToText, isIsoDate, textToDate, weekdayNames, weekdayOf } from './calendar';

describe('calendar', () => {
  it('knows which days exist', () => {
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2023-02-29')).toBe(false);
    expect(isIsoDate('2024-13-01')).toBe(false);
    expect(isIsoDate('15.03.2024')).toBe(false);
  });

  it('moves by days and months', () => {
    expect(addDays({ year: 2024, month: 12, day: 31 }, 1)).toEqual({ year: 2025, month: 1, day: 1 });
    expect(addMonths({ year: 2024, month: 1, day: 31 }, 1)).toEqual({ year: 2024, month: 2, day: 29 });
    expect(addMonths({ year: 2024, month: 1, day: 5 }, -1)).toEqual({ year: 2023, month: 12, day: 5 });
  });

  it('starts the week on Monday', () => {
    expect(weekdayOf({ year: 2024, month: 3, day: 15 })).toBe(4);
    expect(weekdayNames('uk')[0]).toBe('пн');
  });

  it('puts the dots in and turns a full date into ISO', () => {
    expect(textToDate('150')).toBe('15.0');
    expect(textToDate('15.03.2024')).toBe('2024-03-15');
    expect(textToDate('5.3.2024')).toBe('2024-03-05');
    expect(textToDate('2024-03-15')).toBe('2024-03-15');
    expect(textToDate('31.02.2024')).toBe('31.02.2024');
    expect(dateToText('2024-03-15')).toBe('15.03.2024');
    expect(dateToText('15.0')).toBe('15.0');
  });
});
