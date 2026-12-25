import { render } from '@testing-library/react';
import { FULL_JAR, FULL_ROW } from '../model/jarMoney';
import { JarPicture } from './JarPicture';

/** Notes and coins, lying and flying. */
const things = (container: HTMLElement) => container.querySelectorAll('text').length;
const jar = (balance: number) => <JarPicture jarId="jar-1" currency="EUR" balance={balance} />;

const moving = (container: HTMLElement) => container.querySelectorAll('[style*="animation-delay"]').length;

describe('JarPicture', () => {
  it('stands still when the page is opened, and moves only with the money', () => {
    const { container, rerender } = render(jar(600.3));
    expect(things(container)).toBeGreaterThan(0);
    expect(moving(container)).toBe(0);

    rerender(jar(700.3));
    expect(moving(container)).toBeGreaterThan(0);
  });

  it('throws the notes of a deposit into a jar that is drawn full', () => {
    const { container, rerender } = render(jar(5_000_000));
    expect(things(container)).toBe(FULL_JAR);

    rerender(jar(5_000_100));
    expect(things(container)).toBe(FULL_JAR + 2);

    rerender(jar(5_010_100));
    expect(things(container)).toBe(FULL_JAR + 12);
  });

  it('lets as many notes out with a withdrawal as the same deposit throws in', () => {
    const { container, rerender } = render(jar(5_000_000));
    rerender(jar(4_999_000));
    expect(things(container)).toBe(FULL_JAR + 5);
  });

  it('throws in coins for the cents, and empties the jar to the last coin', () => {
    const { container, rerender } = render(jar(0));
    expect(things(container)).toBe(0);

    rerender(jar(1.1));
    expect(things(container)).toBe(2);

    // A note and a coin on their way out, nothing is left inside.
    rerender(jar(0));
    expect(things(container)).toBe(2);
  });

  it('gathers the coins of small deposits up to a full row, and remembers them', () => {
    const { rerender, unmount } = render(jar(0));
    // Six coins in all, and no cents in the balance at the end.
    [0.5, 1, 1.5, 2].forEach((balance) => rerender(jar(balance)));
    unmount();

    const { container } = render(jar(2));
    expect(things(container)).toBe(2 + FULL_ROW);
  });
});
