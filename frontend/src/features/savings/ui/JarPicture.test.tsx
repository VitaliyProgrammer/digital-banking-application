import { render } from '@testing-library/react';
import { depositNotes, FULL_JAR } from '../model/jarNotes';
import { JarPicture } from './JarPicture';

const notes = (container: HTMLElement) => container.querySelectorAll('text').length;

describe('JarPicture', () => {
  it('takes as many notes as the deposit is worth even when it is drawn full, and none on a withdrawal', () => {
    const jar = (balance: number) => <JarPicture currency="UAH" balance={balance} opened />;
    const { container, rerender } = render(jar(5_000_000));
    expect(notes(container)).toBe(FULL_JAR);

    rerender(jar(5_001_000));
    expect(notes(container)).toBe(FULL_JAR + depositNotes(1_000, 'UAH'));
    const flying = container.querySelector('svg > g:last-of-type');

    rerender(jar(5_000_500));
    // The same element: its animation is not played again.
    expect(container.querySelector('svg > g:last-of-type')).toBe(flying);

    rerender(jar(5_020_500));
    expect(container.querySelector('svg > g:last-of-type')).not.toBe(flying);
    expect(notes(container)).toBe(FULL_JAR + depositNotes(20_000, 'UAH'));
  });
});
