import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { DateField } from './DateField';

function Field({ start = '', onChange }: { start?: string; onChange: (value: string) => void }) {
  const [value, setValue] = useState(start);
  return (
    <DateField
      label="Дата"
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

const openCalendar = () => userEvent.click(screen.getByRole('button', { name: 'Відкрити календар' }));

describe('DateField', () => {
  it('takes a typed date and puts the dots in', async () => {
    const onChange = vi.fn();
    render(<Field onChange={onChange} />);

    await userEvent.type(screen.getByLabelText('Дата'), '15032024');

    expect(screen.getByLabelText('Дата')).toHaveValue('15.03.2024');
    expect(onChange).toHaveBeenLastCalledWith('2024-03-15');
  });

  it('leads through the year and the month to a day long ago', async () => {
    const onChange = vi.fn();
    render(<Field start="2024-03-15" onChange={onChange} />);

    await openCalendar();
    await userEvent.click(screen.getByRole('button', { name: /^Березень 2024/ }));
    await userEvent.click(screen.getByRole('button', { name: '2019' }));
    await userEvent.click(screen.getByRole('button', { name: 'Червень' }));
    await userEvent.click(screen.getByRole('button', { name: /^7\sчервня 2019$/ }));

    expect(onChange).toHaveBeenLastCalledWith('2019-06-07');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Відкрити календар' })).toHaveFocus();
  });

  it('works from the keyboard', async () => {
    const onChange = vi.fn();
    render(<Field start="2024-03-31" onChange={onChange} />);

    await openCalendar();
    expect(screen.getByRole('button', { name: /^31\sберезня 2024$/ })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('2024-04-08');

    await openCalendar();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not go past today', async () => {
    render(<Field onChange={vi.fn()} />);

    await openCalendar();

    expect(screen.getByRole('button', { name: 'Далі' })).toBeDisabled();
  });
});
