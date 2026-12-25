import { render } from '@testing-library/react';
import { FULL_JAR } from '../model/jarNotes';
import { JarPicture } from './JarPicture';

const notes = (container: HTMLElement) => container.querySelectorAll('text').length;

describe('JarPicture', () => {
  it('still takes the notes of a deposit when it is drawn full, and nothing flies in on a withdrawal', () => {
    const jar = (balance: number) => <JarPicture currency="UAH" balance={balance} opened />;
    const { container, rerender } = render(jar(5_000_000));
    expect(notes(container)).toBe(FULL_JAR);

    rerender(jar(5_001_000));
    const thrown = notes(container) - FULL_JAR;
    expect(thrown).toBeGreaterThan(0);
    const flying = container.querySelector('svg > g:last-of-type');

    rerender(jar(5_000_500));
    // The same element: its animation is not played again.
    expect(container.querySelector('svg > g:last-of-type')).toBe(flying);

    rerender(jar(5_002_000));
    expect(container.querySelector('svg > g:last-of-type')).not.toBe(flying);
    expect(notes(container)).toBe(FULL_JAR + thrown);
  });
});
