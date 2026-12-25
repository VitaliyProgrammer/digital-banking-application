import { render } from '@testing-library/react';
import { FULL_JAR } from '../model/jarMoney';
import { JarPicture } from './JarPicture';

/** Notes and coins, lying and flying. */
const things = (container: HTMLElement) => container.querySelectorAll('text').length;
const jar = (balance: number) => <JarPicture currency="EUR" balance={balance} opened />;

describe('JarPicture', () => {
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

  it('throws in a coin for the cents, and empties the jar to the last coin', () => {
    const { container, rerender } = render(jar(0));
    expect(things(container)).toBe(0);

    rerender(jar(1.5));
    expect(things(container)).toBe(3);

    // Two notes and a coin on their way out, nothing is left inside.
    rerender(jar(0));
    expect(things(container)).toBe(3);
  });
});
