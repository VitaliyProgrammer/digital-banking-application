import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { SelectField } from './SelectField';

const OPTIONS = ['Київ', 'Львів', 'Одеса'].map((label) => ({ value: label, label }));

function City() {
  const [city, setCity] = useState('');
  return (
    <SelectField label="Місто" placeholder="Оберіть" options={OPTIONS} value={city} onChange={setCity} />
  );
}

describe('SelectField', () => {
  it('is used with the keyboard alone', async () => {
    render(<City />);
    const field = screen.getByRole('combobox', { name: 'Місто' });
    expect(field).toHaveTextContent('Оберіть');

    await userEvent.tab();
    await userEvent.keyboard('{Enter}{ArrowDown}{Enter}');
    expect(field).toHaveTextContent('Львів');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: 'Львів' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{End}{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(field).toHaveTextContent('Львів');
    expect(field).toHaveFocus();
  });

  it('closes on a click outside without choosing', async () => {
    render(<City />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Місто' }));
    expect(screen.getAllByRole('option')).toHaveLength(3);

    await userEvent.click(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
