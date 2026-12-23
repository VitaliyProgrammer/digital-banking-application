import { act, renderHook } from '@testing-library/react';
import { useSecondsLeft } from './useSecondsLeft';

describe('useSecondsLeft', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down to zero and stays there', () => {
    const { result } = renderHook(({ deadline }) => useSecondsLeft(deadline), {
      initialProps: { deadline: Date.now() + 30_000 },
    });
    expect(result.current).toBe(30);

    act(() => vi.advanceTimersByTime(10_000));
    expect(result.current).toBe(20);

    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current).toBe(0);
  });
});
