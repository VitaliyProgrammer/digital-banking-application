import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Carousel } from './Carousel';

/** jsdom has no layout: the row is 500px wide, its content is 1200px, an item takes 200px with the gap. */
function layOut(list: HTMLElement, scrollLeft: number) {
  Object.defineProperties(list, {
    clientWidth: { value: 500, configurable: true },
    scrollWidth: { value: 1200, configurable: true },
    scrollLeft: { value: scrollLeft, configurable: true },
  });
  Array.from(list.children).forEach((item, index) => {
    item.getBoundingClientRect = () => new DOMRect(index * 200 - scrollLeft, 0, 180, 100);
  });
  fireEvent.scroll(list);
}

function renderRow() {
  render(
    <Carousel aria-label="Рахунки" current={0}>
      {['a', 'b', 'c', 'd', 'e', 'f'].map((name) => (
        <li key={name}>{name}</li>
      ))}
    </Carousel>,
  );
  const list = screen.getByRole('list', { name: 'Рахунки' });
  const scrollBy = vi.fn();
  list.scrollBy = scrollBy;
  return { list, scrollBy };
}

describe('Carousel', () => {
  it('has no arrows while everything fits', () => {
    renderRow();

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows an arrow only on the side where something is hidden', () => {
    const { list } = renderRow();

    layOut(list, 0);
    expect(screen.queryByRole('button', { name: 'Гортати назад' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Гортати вперед' })).toBeInTheDocument();

    layOut(list, 300);
    expect(screen.getAllByRole('button')).toHaveLength(2);

    layOut(list, 700);
    expect(screen.getByRole('button', { name: 'Гортати назад' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Гортати вперед' })).not.toBeInTheDocument();
  });

  it('moves smoothly by the items seen in full', async () => {
    const { list, scrollBy } = renderRow();
    layOut(list, 300);

    await userEvent.click(screen.getByRole('button', { name: 'Гортати вперед' }));
    await userEvent.click(screen.getByRole('button', { name: 'Гортати назад' }));

    expect(scrollBy).toHaveBeenNthCalledWith(1, { left: 400, behavior: 'smooth' });
    expect(scrollBy).toHaveBeenNthCalledWith(2, { left: -400, behavior: 'smooth' });
  });
});
