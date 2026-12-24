import { groupByKyivDay } from './kyivDays';

function entry(id: string, createdAt: string) {
  return { id, createdAt };
}

describe('groupByKyivDay', () => {
  it('keeps the order of the statement and starts a new day at Kyiv midnight', () => {
    const days = groupByKyivDay(
      [
        // 22:30 UTC on the 17th is 00:30 on the 18th in Kyiv (UTC+2).
        entry('t3', '2026-11-17T22:30:00Z'),
        entry('t2', '2026-11-17T21:30:00Z'),
        entry('t1', '2026-11-17T08:00:00Z'),
      ],
      ({ createdAt }) => createdAt,
    );

    expect(days.map((day) => day.key)).toEqual(['2026-11-18', '2026-11-17']);
    expect(days[1]?.entries.map((item) => item.id)).toEqual(['t2', 't1']);
  });

  it('has no days for an empty statement', () => {
    expect(groupByKyivDay([], ({ createdAt }) => createdAt)).toEqual([]);
  });
});
