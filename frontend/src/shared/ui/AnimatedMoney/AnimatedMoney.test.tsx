import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnimatedMoney } from './AnimatedMoney';
import { countedAmount } from './countedAmount';

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('countedAmount', () => {
  it('starts and ends exactly at the amounts of the bank', () => {
    expect(countedAmount(48215.3, 46215.3, 0)).toBe(48215.3);
    expect(countedAmount(48215.3, 46215.3, 1)).toBe(46215.3);
    expect(countedAmount(48215.3, 46215.3, 1.4)).toBe(46215.3);
  });

  it('shows only whole kopiykas on the way', () => {
    const middle = countedAmount(0.1, 0.7, 0.37);
    expect(Number(middle.toFixed(2))).toBe(middle);
  });
});

describe('AnimatedMoney', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows the first amount at once', () => {
    const { container } = render(<AnimatedMoney name="card" amount={500} currency="UAH" />);
    expect(container).toHaveTextContent('500,00 ₴');
  });

  it('counts down to the new amount', () => {
    const { container, rerender } = render(<AnimatedMoney name="card" amount={500} currency="UAH" />);
    rerender(<AnimatedMoney name="card" amount={300} currency="UAH" />);

    pass(200);
    const onTheWay = Number.parseFloat(container.textContent);
    expect(onTheWay).toBeLessThan(500);
    expect(onTheWay).toBeGreaterThan(300);

    pass(600);
    expect(container).toHaveTextContent('300,00 ₴');
  });

  it('counts from the amount seen on another screen', () => {
    render(<AnimatedMoney name="card" amount={500} currency="UAH" />).unmount();
    const { container } = render(<AnimatedMoney name="card" amount={300} currency="UAH" />);

    expect(container).toHaveTextContent('500,00 ₴');
    pass(800);
    expect(container).toHaveTextContent('300,00 ₴');
  });

  it('does not count when another account is chosen', () => {
    const { container, rerender } = render(<AnimatedMoney name="card" amount={500} currency="UAH" />);
    rerender(<AnimatedMoney name="dollars" amount={20} currency="USD" />);
    expect(container).toHaveTextContent('$ 20,00');
  });

  it('changes at once for a client who asked for less movement', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { container, rerender } = render(<AnimatedMoney name="card" amount={500} currency="UAH" />);
    rerender(<AnimatedMoney name="card" amount={300} currency="UAH" />);
    pass(20);
    expect(container).toHaveTextContent('300,00 ₴');
  });
});
